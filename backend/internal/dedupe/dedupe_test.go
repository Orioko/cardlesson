package dedupe

import "testing"

func TestIndex(t *testing.T) {
	idx := NewIndex([]Values{{Ru: "Кот", En: "cat"}})

	cases := []struct {
		name string
		w    Values
		want bool
	}{
		{"case and spaces are ignored", Values{Ru: " кот ", En: "CAT"}, true},
		{"languages swapped", Values{En: "кот", Ko: "cat"}, true},
		{"translation used when the main field is empty", Values{TrRu: "кот", En: "cat"}, true},
		{"different word", Values{Ru: "кот", En: "dog"}, false},
		{"a third language makes it a different word", Values{Ru: "кот", En: "cat", Ko: "고양이"}, false},
		{"a single value is never a duplicate", Values{En: "cat"}, false},
	}
	for _, c := range cases {
		if got := idx.Has(c.w); got != c.want {
			t.Errorf("%s: Has = %v, want %v", c.name, got, c.want)
		}
	}
}

func TestKey(t *testing.T) {
	if got := Key(Values{Ru: "Б", En: "а"}); got != "а|б" {
		t.Errorf("Key = %q", got)
	}
	if got := Key(Values{}); got != "" {
		t.Errorf("empty word: Key = %q", got)
	}
}
