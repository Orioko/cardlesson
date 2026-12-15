import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ERROR_MESSAGES } from '../../../shared/constants/errors';
import { LANGS, type Lang } from '../../../shared/types/lang';
import type { Word } from '../../../shared/types/word';
import { createWordInput, getTodayWordsCount } from '../../../shared/utils/wordDataHelpers';
import { addWord, deleteWord, fetchWords, updateWord } from '../api/wordsApi';
import { AppScreen } from '../components/AppScreen';
import { PrimaryButton } from '../components/PrimaryButton';
import { MutedText } from '../components/Typography';
import { getFrontCardLanguage, getSelectedLanguages } from '../shared/storage/languageSettings';
import { onSynced } from '../shared/sync/backgroundSync';
import { theme } from '../shared/theme/theme';
import { DictionaryStats } from './dictionary/DictionaryStats';
import { filterWords, getCardFaces } from './dictionary/dictionaryWords';
import { useWordForm } from './dictionary/useWordForm';
import { WordFlipCard } from './dictionary/WordFlipCard';
import { WordForm } from './dictionary/WordForm';

export const DictionaryScreen = () => {
  const { t } = useTranslation();
  const form = useWordForm();

  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [selectedLangs, setSelectedLangs] = useState<Lang[]>(LANGS);
  const [frontLang, setFrontLang] = useState<Lang>('ru');
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});

  const loadWords = useCallback(async () => {
    try {
      const [loadedWords, loadedLangs, loadedFrontLang] = await Promise.all([
        fetchWords(),
        getSelectedLanguages(),
        getFrontCardLanguage(),
      ]);
      setSelectedLangs(loadedLangs);
      setFrontLang(loadedFrontLang ?? 'ru');
      setWords(loadedWords);
    } catch {
      setWords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadWords();
      return onSynced(() => void loadWords());
    }, [loadWords])
  );

  const visibleWords = useMemo(() => filterWords(words, searchQuery), [words, searchQuery]);
  const addedToday = useMemo(() => getTodayWordsCount(words), [words]);

  const closeSearch = () => {
    setIsSearchVisible(false);
    setSearchQuery('');
  };

  const handleToggleSearch = () => {
    if (isSearchVisible) {
      closeSearch();
      return;
    }
    form.clear();
    setIsSearchVisible(true);
  };

  const handleSave = async () => {
    try {
      const input = createWordInput(form.values);
      if (form.editingWordId) {
        await updateWord(form.editingWordId, input);
      } else {
        await addWord(input);
      }
      setWords(await fetchWords());
      form.clear();
    } catch (error) {
      const isDuplicate = error instanceof Error && error.message === ERROR_MESSAGES.DUPLICATE_WORD;
      Alert.alert(t('error'), t(isDuplicate ? 'duplicateWordError' : 'failedSaveWord'));
    }
  };

  const handleDelete = async (wordId: string) => {
    try {
      await deleteWord(wordId);
      setWords(await fetchWords());
      if (form.editingWordId === wordId) {
        form.clear();
      }
    } catch {
      Alert.alert(t('error'), t('failedDeleteWord'));
    }
  };

  const confirmDelete = (word: Word, title: string) => {
    Alert.alert(t('confirmDeleteWord'), title, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('delete'), style: 'destructive', onPress: () => void handleDelete(word.id) },
    ]);
  };

  const renderWord = ({ item }: { item: Word }) => {
    const faces = getCardFaces(item, frontLang);
    return (
      <WordFlipCard
        faces={faces}
        isFlipped={Boolean(flipped[item.id])}
        noTranslationLabel={t('translationNotSpecified')}
        onFlip={() => setFlipped((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
        onEdit={() => form.startEdit(item)}
        onDelete={() => confirmDelete(item, faces.front)}
      />
    );
  };

  return (
    <AppScreen currentScreen="Dictionary">
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : theme.spacing.md}
      >
        <DictionaryStats
          total={words.length}
          addedToday={addedToday}
          isSearchVisible={isSearchVisible}
          onToggleSearch={handleToggleSearch}
        />

        {isSearchVisible && (
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t('searchWordsPlaceholder')}
            style={styles.searchInput}
          />
        )}

        <Animated.View style={{ transform: [{ scale: form.buttonScale }] }}>
          <PrimaryButton
            label={form.isVisible ? t('closeForm') : t('addNewWord')}
            onPress={() => form.toggle(closeSearch)}
            disabled={form.isAnimating}
          />
        </Animated.View>

        {form.isVisible && (
          <WordForm
            langs={selectedLangs}
            values={form.values}
            isEditing={form.editingWordId !== null}
            animatedStyle={form.animatedStyle}
            onChange={form.setField}
            onSave={() => void handleSave()}
            onCancelEdit={form.clear}
          />
        )}

        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" />
          </View>
        ) : (
          !form.isVisible && (
            <FlatList
              data={visibleWords}
              keyExtractor={(item) => item.id}
              renderItem={renderWord}
              contentContainerStyle={styles.list}
              keyboardShouldPersistTaps="always"
              ListEmptyComponent={<MutedText>{t('noWords')}</MutedText>}
            />
          )
        )}
      </KeyboardAvoidingView>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: theme.spacing.lg,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    color: theme.colors.textPrimary,
    backgroundColor: theme.colors.surface,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: theme.spacing.sm,
    paddingBottom: 24,
  },
});
