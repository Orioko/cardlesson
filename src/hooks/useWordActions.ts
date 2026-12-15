import { useState } from 'react';
import type { WordInput } from '../../shared/types/word';
import { getUserId } from '../utils/localAuth';
import { deleteWord } from '../utils/wordsApi';

interface UseWordActionsProps {
  onWordUpdated?: () => void;
}

export const useWordActions = ({ onWordUpdated }: UseWordActionsProps = {}) => {
  const [editingWord, setEditingWord] = useState<{ id: string; data: WordInput } | null>(null);
  const [deletingWordId, setDeletingWordId] = useState<string | null>(null);

  const handleEdit = (wordId: string, wordData: WordInput) => {
    setEditingWord({ id: wordId, data: wordData });
  };

  const handleDelete = (wordId: string) => {
    setDeletingWordId(wordId);
  };

  const confirmDelete = async (onDeleteSuccess?: (wordId: string) => void) => {
    const userId = getUserId();
    if (!deletingWordId || !userId) {
      return;
    }

    const wordIdToDelete = deletingWordId;
    setDeletingWordId(null);

    // The word leaves the list at once while the request runs in the background.
    if (onDeleteSuccess) {
      onDeleteSuccess(wordIdToDelete);
    }

    try {
      await deleteWord(wordIdToDelete);
    } catch (error) {
      console.error('Failed to delete word on server:', error);
    } finally {
      // Reload from the server: on failure the word comes back.
      if (onWordUpdated) {
        onWordUpdated();
      }
    }
  };

  const cancelDelete = () => {
    setDeletingWordId(null);
  };

  const clearEditingWord = () => {
    setEditingWord(null);
  };

  return {
    editingWord,
    deletingWordId,
    handleEdit,
    handleDelete,
    confirmDelete,
    cancelDelete,
    clearEditingWord,
  };
};
