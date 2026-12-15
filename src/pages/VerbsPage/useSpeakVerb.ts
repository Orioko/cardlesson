import { useCallback } from 'react';
import { type IrregularVerb } from '../../../shared/constants/irregularVerbs';
import { useSpeechSynthesis } from '../../hooks/useSpeechSynthesis';

export const useSpeakVerb = () => {
  const { isSupported, speak } = useSpeechSynthesis();
  const speakVerb = useCallback(
    (verb: IrregularVerb) => {
      speak([verb.base, verb.past, verb.participle].join(', ').replace(/\//g, ' or '), {
        lang: 'en-US',
        rate: 0.9,
      });
    },
    [speak]
  );
  return { isSupported, speakVerb };
};
