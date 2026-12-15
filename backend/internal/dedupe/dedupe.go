// Package dedupe detects duplicate words. The frontend used to do it; now only the server does.
package dedupe

import (
	"slices"
	"strings"
)

// Values returns the word in three languages: the main field, or the translation when it is empty.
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

// Key is a comparison key; it is empty when the word has no values.
func Key(w Values) string { return strings.Join(Normalized(w), "|") }

// Equal reports whether both words have at least two languages and the same values.
func Equal(a, b []string) bool {
	return len(a) >= 2 && slices.Equal(a, b)
}

// Index holds existing words to check new ones against.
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

// Add remembers a word; words with fewer than two languages are never duplicates and are not stored.
func (i *Index) Add(w Values) {
	if n := Normalized(w); len(n) >= 2 {
		i.keys[strings.Join(n, "|")] = true
	}
}

// Has reports whether the word is already present.
func (i *Index) Has(w Values) bool {
	n := Normalized(w)
	return len(n) >= 2 && i.keys[strings.Join(n, "|")]
}
