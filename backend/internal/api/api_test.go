package api

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"

	"cardlesson/internal/config"
	"cardlesson/internal/store"
)

const testOrigin = "https://orioko.github.io"

func newTestServer(t *testing.T) *httptest.Server {
	t.Helper()
	st, err := store.Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { st.Close() })
	cfg := config.Config{AllowedOrigins: []string{testOrigin}, SessionTTL: time.Hour}
	srv := httptest.NewServer(New(cfg, st).Handler())
	t.Cleanup(srv.Close)
	return srv
}

func call(t *testing.T, srv *httptest.Server, method, path, token string, body any, out any) int {
	t.Helper()
	var rd io.Reader
	if body != nil {
		b, err := json.Marshal(body)
		if err != nil {
			t.Fatal(err)
		}
		rd = bytes.NewReader(b)
	}
	req, err := http.NewRequest(method, srv.URL+path, rd)
	if err != nil {
		t.Fatal(err)
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	if out != nil {
		if err := json.NewDecoder(resp.Body).Decode(out); err != nil {
			t.Fatalf("%s %s: response is not JSON: %v", method, path, err)
		}
	}
	return resp.StatusCode
}

func registerUser(t *testing.T, srv *httptest.Server, email string) string {
	t.Helper()
	var auth authResponse
	if code := call(t, srv, "POST", "/api/auth/register", "", credentials{email, "secret12"}, &auth); code != http.StatusCreated {
		t.Fatalf("register %s: status %d", email, code)
	}
	return auth.Token
}

func TestAuthFlow(t *testing.T) {
	srv := newTestServer(t)

	var auth authResponse
	if code := call(t, srv, "POST", "/api/auth/register", "", credentials{" Anna@Mail.com ", "secret12"}, &auth); code != http.StatusCreated {
		t.Fatalf("register: status %d", code)
	}
	if auth.User.Email != "anna@mail.com" || auth.User.Name != "anna" || auth.Token == "" {
		t.Fatalf("unexpected register response: %+v", auth)
	}

	var e apiError
	if code := call(t, srv, "POST", "/api/auth/register", "", credentials{"anna@mail.com", "other123"}, &e); code != http.StatusConflict || e.Error != "user_exists" {
		t.Fatalf("repeated register: status %d, %+v", code, e)
	}
	if code := call(t, srv, "POST", "/api/auth/register", "", credentials{"bad login!", "secret12"}, nil); code != http.StatusBadRequest {
		t.Fatalf("bad login: status %d", code)
	}
	if code := call(t, srv, "POST", "/api/auth/register", "", credentials{"short@mail.com", "123"}, nil); code != http.StatusBadRequest {
		t.Fatalf("short password: status %d", code)
	}

	if code := call(t, srv, "POST", "/api/auth/login", "", credentials{"anna@mail.com", "wrong123"}, nil); code != http.StatusUnauthorized {
		t.Fatalf("wrong password: status %d", code)
	}
	if code := call(t, srv, "POST", "/api/auth/login", "", credentials{"nobody@mail.com", "secret12"}, nil); code != http.StatusUnauthorized {
		t.Fatalf("unknown user: status %d", code)
	}
	var login authResponse
	if code := call(t, srv, "POST", "/api/auth/login", "", credentials{"ANNA@mail.com", "secret12"}, &login); code != http.StatusOK || login.User.ID != auth.User.ID {
		t.Fatalf("login: status %d, %+v", code, login)
	}

	var me userJSON
	if code := call(t, srv, "GET", "/api/auth/me", login.Token, nil, &me); code != http.StatusOK || me.ID != auth.User.ID {
		t.Fatalf("me: status %d, %+v", code, me)
	}
	if code := call(t, srv, "POST", "/api/auth/logout", login.Token, nil, nil); code != http.StatusNoContent {
		t.Fatalf("logout: status %d", code)
	}
	if code := call(t, srv, "GET", "/api/auth/me", login.Token, nil, nil); code != http.StatusUnauthorized {
		t.Fatalf("token after logout: status %d", code)
	}
	if code := call(t, srv, "GET", "/api/auth/me", auth.Token, nil, nil); code != http.StatusOK {
		t.Fatalf("first session: status %d", code)
	}
	if code := call(t, srv, "GET", "/api/words", "", nil, nil); code != http.StatusUnauthorized {
		t.Fatalf("no token: status %d", code)
	}
}

func TestWordsCRUDAndIsolation(t *testing.T) {
	srv := newTestServer(t)
	anna := registerUser(t, srv, "anna@mail.com")
	bob := registerUser(t, srv, "bob")

	var created wordJSON
	in := map[string]any{"ru": "Кот", "en": "Cat", "ko": "", "translations": map[string]string{"ru": "Кот", "en": "Cat", "ko": ""}}
	if code := call(t, srv, "POST", "/api/words", anna, in, &created); code != http.StatusCreated {
		t.Fatalf("create: status %d", code)
	}
	if created.ID == "" || created.CreatedAt == "" || created.Translations.En != "Cat" {
		t.Fatalf("unexpected word: %+v", created)
	}

	var offline wordJSON
	call(t, srv, "POST", "/api/words", anna, map[string]any{"ru": "Дом", "en": "House", "createdAt": "2026-01-02T03:04:05.000Z"}, &offline)
	if offline.CreatedAt != "2026-01-02T03:04:05.000Z" {
		t.Fatalf("offline word date was not kept: %s", offline.CreatedAt)
	}
	var future wordJSON
	call(t, srv, "POST", "/api/words", anna, map[string]any{"ru": "Лес", "en": "Forest", "createdAt": "2099-01-01T00:00:00.000Z"}, &future)
	if strings.HasPrefix(future.CreatedAt, "2099") {
		t.Fatalf("future date was accepted: %s", future.CreatedAt)
	}
	for _, id := range []string{offline.ID, future.ID} {
		call(t, srv, "DELETE", "/api/words/"+id, anna, nil, nil)
	}

	var e apiError
	dup := map[string]any{"ru": "cat", "en": " КОТ "}
	if code := call(t, srv, "POST", "/api/words", anna, dup, &e); code != http.StatusConflict || e.Error != "duplicate_word" {
		t.Fatalf("duplicate: status %d, %+v", code, e)
	}
	if code := call(t, srv, "POST", "/api/words", anna, map[string]any{"ru": "Один"}, nil); code != http.StatusBadRequest {
		t.Fatalf("single field: status %d", code)
	}
	if code := call(t, srv, "POST", "/api/words", bob, dup, nil); code != http.StatusCreated {
		t.Fatalf("another user's word: status %d", code)
	}

	if code := call(t, srv, "PATCH", "/api/words/"+created.ID, bob, map[string]any{"ru": "взлом"}, nil); code != http.StatusNotFound {
		t.Fatalf("PATCH another user's word: status %d", code)
	}
	if code := call(t, srv, "DELETE", "/api/words/"+created.ID, bob, nil, nil); code != http.StatusNotFound {
		t.Fatalf("DELETE another user's word: status %d", code)
	}
	var bobWords []wordJSON
	call(t, srv, "GET", "/api/words", bob, nil, &bobWords)
	if len(bobWords) != 1 {
		t.Fatalf("bob has %d words, want 1", len(bobWords))
	}

	var updated wordJSON
	patch := map[string]any{"ko": "고양이", "translations": map[string]string{"ko": "고양이"}, "id": created.ID, "userId": "чужой"}
	if code := call(t, srv, "PATCH", "/api/words/"+created.ID, anna, patch, &updated); code != http.StatusOK {
		t.Fatalf("PATCH: status %d", code)
	}
	if updated.Ru != "Кот" || updated.Ko != "고양이" || updated.Translations.Ko != "고양이" || updated.UserID == "чужой" {
		t.Fatalf("PATCH changed the wrong fields: %+v", updated)
	}
	if code := call(t, srv, "PATCH", "/api/words/"+created.ID, anna, map[string]any{"en": "", "ko": "", "translations": map[string]string{"en": "", "ko": ""}}, nil); code != http.StatusBadRequest {
		t.Fatalf("PATCH down to one language: status %d", code)
	}

	if code := call(t, srv, "DELETE", "/api/words/"+created.ID, anna, nil, nil); code != http.StatusNoContent {
		t.Fatalf("DELETE: status %d", code)
	}
	var annaWords []wordJSON
	call(t, srv, "GET", "/api/words", anna, nil, &annaWords)
	if len(annaWords) != 0 {
		t.Fatalf("%d words left after delete", len(annaWords))
	}
}

func TestImportAndDedupe(t *testing.T) {
	srv := newTestServer(t)
	tok := registerUser(t, srv, "anna@mail.com")
	call(t, srv, "POST", "/api/words", tok, map[string]any{"ru": "Кот", "en": "Cat"}, nil)

	req := map[string]any{"words": []map[string]any{
		{"id": "word_1", "userId": "old", "ru": "Собака", "en": "Dog", "createdAt": "2025-01-02T03:04:05.000Z"},
		{"ru": "cat", "en": "кот"},    // duplicate of a stored word
		{"ru": "Собака", "en": "dog"}, // duplicate within the file
		{"ru": "Одно"},                // fewer than two languages
		{"ru": "Дом", "en": "House", "createdAt": 1700000000000},
	}}
	var resp importResponse
	if code := call(t, srv, "POST", "/api/words/import", tok, req, &resp); code != http.StatusOK {
		t.Fatalf("import: status %d", code)
	}
	if resp.AddedCount != 2 || resp.DuplicatesCount != 2 || resp.ErrorCount != 1 {
		t.Fatalf("import counted %+v", resp)
	}
	if resp.Words[0].CreatedAt != "2025-01-02T03:04:05.000Z" || resp.Words[0].ID == "word_1" {
		t.Fatalf("import must keep the date and assign a new id: %+v", resp.Words[0])
	}

	var words []wordJSON
	call(t, srv, "GET", "/api/words", tok, nil, &words)
	if len(words) != 3 || words[0].Ru != "Кот" {
		t.Fatalf("want 3 words, newest first: %+v", words)
	}

	call(t, srv, "PATCH", "/api/words/"+words[1].ID, tok, map[string]any{"ru": "кот", "en": "CAT"}, nil)
	var d dedupeResponse
	if code := call(t, srv, "POST", "/api/words/dedupe", tok, nil, &d); code != http.StatusOK || d.DuplicatesCount != 1 || d.UniqueWordsCount != 2 {
		t.Fatalf("dedupe: status %d, %+v", code, d)
	}
}

func TestSettings(t *testing.T) {
	srv := newTestServer(t)
	tok := registerUser(t, srv, "anna@mail.com")

	var st settingsJSON
	call(t, srv, "GET", "/api/settings", tok, nil, &st)
	if st.Saved || st.AppLanguage != "en" || len(st.SelectedLanguages) != 3 || st.FrontCardLanguage != nil {
		t.Fatalf("default settings: %+v", st)
	}

	ko := "ko"
	in := settingsInput{AppLanguage: "ru", FrontCardLanguage: &ko, SelectedLanguages: []string{"ru", "ko", "ko", "xx"}}
	if code := call(t, srv, "PUT", "/api/settings", tok, in, &st); code != http.StatusOK {
		t.Fatalf("PUT: status %d", code)
	}
	call(t, srv, "GET", "/api/settings", tok, nil, &st)
	if !st.Saved || st.AppLanguage != "ru" || *st.FrontCardLanguage != "ko" || len(st.SelectedLanguages) != 2 {
		t.Fatalf("saved settings: %+v", st)
	}

	on := true
	call(t, srv, "PUT", "/api/settings", tok, settingsInput{AppLanguage: "ru", SelectedLanguages: []string{"ru", "en"}, BackupReminder: &on}, &st)
	if !st.BackupReminder {
		t.Fatalf("reminder was not enabled: %+v", st)
	}
	call(t, srv, "PUT", "/api/settings", tok, map[string]any{"appLanguage": "en", "selectedLanguages": []string{"ru", "en"}}, &st)
	if !st.BackupReminder || st.AppLanguage != "en" {
		t.Fatalf("PUT without backupReminder reset the reminder: %+v", st)
	}

	bad := settingsInput{AppLanguage: "ru", SelectedLanguages: []string{"ru"}}
	if code := call(t, srv, "PUT", "/api/settings", tok, bad, nil); code != http.StatusBadRequest {
		t.Fatalf("one language: status %d", code)
	}
}

func TestTimerRecords(t *testing.T) {
	srv := newTestServer(t)
	tok := registerUser(t, srv, "anna@mail.com")

	for i := 1; i <= 7; i++ {
		rec := map[string]any{"minutes": 3, "wordsCompleted": i, "date": int64(1_700_000_000_000 + i*1000)}
		if code := call(t, srv, "POST", "/api/timer-records", tok, rec, nil); code != http.StatusNoContent {
			t.Fatalf("record %d: status %d", i, code)
		}
	}
	call(t, srv, "POST", "/api/timer-records", tok, map[string]any{"minutes": 1, "wordsCompleted": 9}, nil)
	if code := call(t, srv, "POST", "/api/timer-records", tok, map[string]any{"minutes": 0, "wordsCompleted": 1}, nil); code != http.StatusBadRequest {
		t.Fatalf("0 minutes: status %d", code)
	}

	var recs map[string][]timerRecordJSON
	call(t, srv, "GET", "/api/timer-records", tok, nil, &recs)
	if len(recs["3"]) != store.MaxRecordsPerDuration || recs["3"][0].WordsCompleted != 7 || recs["3"][4].WordsCompleted != 3 {
		t.Fatalf("3-minute records: %+v", recs["3"])
	}
	if len(recs["1"]) != 1 {
		t.Fatalf("1-minute records: %+v", recs["1"])
	}

	call(t, srv, "DELETE", "/api/timer-records", tok, nil, nil)
	recs = nil // decoding into a non-empty map would add keys to the old ones
	call(t, srv, "GET", "/api/timer-records", tok, nil, &recs)
	if len(recs) != 0 {
		t.Fatalf("after clear: %+v", recs)
	}
}

func TestCORS(t *testing.T) {
	srv := newTestServer(t)
	preflight := func(origin string) *http.Response {
		req, _ := http.NewRequest("OPTIONS", srv.URL+"/api/words", nil)
		req.Header.Set("Origin", origin)
		req.Header.Set("Access-Control-Request-Method", "POST")
		resp, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		resp.Body.Close()
		return resp
	}
	ok := preflight(testOrigin)
	if ok.StatusCode != http.StatusNoContent || ok.Header.Get("Access-Control-Allow-Origin") != testOrigin {
		t.Fatalf("allowed origin: %d %q", ok.StatusCode, ok.Header.Get("Access-Control-Allow-Origin"))
	}
	if evil := preflight("https://evil.example"); evil.Header.Get("Access-Control-Allow-Origin") != "" {
		t.Fatal("CORS must not allow a foreign site")
	}
}

func TestLoginRateLimit(t *testing.T) {
	srv := newTestServer(t)
	limited := false
	for i := 0; i < 15; i++ {
		if call(t, srv, "POST", "/api/auth/login", "", credentials{"x@mail.com", "wrong123"}, nil) == http.StatusTooManyRequests {
			limited = true
			break
		}
	}
	if !limited {
		t.Fatal("login must be limited after 10 attempts")
	}
}

func TestRejectsUnknownFieldsAndHugeBody(t *testing.T) {
	srv := newTestServer(t)
	tok := registerUser(t, srv, "anna@mail.com")
	if code := call(t, srv, "PUT", "/api/settings", tok, map[string]any{"appLanguage": "ru", "isAdmin": true}, nil); code != http.StatusBadRequest {
		t.Fatalf("unknown field: status %d", code)
	}
	huge := map[string]any{"ru": string(bytes.Repeat([]byte("а"), smallBody)), "en": "x"}
	if code := call(t, srv, "POST", "/api/words", tok, huge, nil); code != http.StatusRequestEntityTooLarge {
		t.Fatalf("huge body: status %d", code)
	}
}

func TestLoginLimitPerAccount(t *testing.T) {
	srv := newTestServer(t)
	registerUser(t, srv, "victim@mail.com")
	st, _ := store.Open(filepath.Join(t.TempDir(), "x.db"))
	defer st.Close()
	s := New(config.Config{SessionTTL: time.Hour}, st)
	limited := false
	for i := 0; i < 30; i++ {
		if !s.loginLimit.Allow("victim@mail.com") {
			limited = true
			break
		}
	}
	if !limited {
		t.Fatal("login must be limited after 20 attempts on one account")
	}
	if !s.loginLimit.Allow("other@mail.com") {
		t.Fatal("one account limit must not affect others")
	}
}

func TestRateLimiterKeyCap(t *testing.T) {
	l := newRateLimiter(1, time.Hour)
	for i := 0; i < maxLimiterKeys; i++ {
		l.Allow(strconv.Itoa(i))
	}
	if l.Allow("ещё-один") {
		t.Fatal("new keys must be refused above the key cap")
	}
	if len(l.buckets) > maxLimiterKeys {
		t.Fatalf("map grew to %d", len(l.buckets))
	}
}
