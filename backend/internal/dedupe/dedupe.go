package dedupe

import (
	"slices"
	"strings"
)

type Values struct {
	Ru, En, Ko       string
	TrRu, TrEn, TrKo string
}

func pick(main, translation string) string {
	v := main
	if v == "" {
		v = translation
	}
	return strings.ToLower(strings.TrimSpace(v))
}

// Normalized returns the non-empty values, lowercased and sorted. Language order does not matter:
// "кот / cat" and "cat / кот" are the same word.
func Normalized(w Values) []string {
	out := make([]string, 0, 3)
	for _, v := range []string{pick(w.Ru, w.TrRu), pick(w.En, w.TrEn), pick(w.Ko, w.TrKo)} {
		if v != "" {
			out = append(out, v)
		}
	}
	slices.Sort(out)
	return out
}

func Key(w Values) string { return strings.Join(Normalized(w), "|") }

func Equal(a, b []string) bool {
	return len(a) >= 2 && slices.Equal(a, b)
}

type Index struct {
	keys map[string]bool
}

func NewIndex(existing []Values) *Index {
	idx := &Index{keys: make(map[string]bool, len(existing))}
	for _, w := range existing {
		idx.Add(w)
	}
	return idx
}

func (i *Index) Add(w Values) {
	if n := Normalized(w); len(n) >= 2 {
		i.keys[strings.Join(n, "|")] = true
	}
}

func (i *Index) Has(w Values) bool {
	n := Normalized(w)
	return len(n) >= 2 && i.keys[strings.Join(n, "|")]
}
