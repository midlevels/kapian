import './styles.css';
import { characterDecks } from './characters.js';
import { selectSessionCharacters } from './quiz.js';
import type {
  Character,
  CharacterDifficulty,
  CharacterScript,
  SessionConfiguration,
} from './types.js';

function requireElement<T extends HTMLElement>(
  id: string,
  elementType: { new (): T },
): T {
  const element = document.getElementById(id);
  if (!(element instanceof elementType)) {
    throw new Error(`Expected #${id} to be present in the page.`);
  }
  return element;
}

const elements = {
  setupPanel: requireElement('setup-panel', HTMLElement),
  setupForm: requireElement('setup-form', HTMLFormElement),
  difficultySelect: requireElement('difficulty-select', HTMLSelectElement),
  scriptSelect: requireElement('script-select', HTMLSelectElement),
  countInput: requireElement('count-input', HTMLInputElement),
  startButton: requireElement('start-button', HTMLButtonElement),
  studyPanel: requireElement('study-panel', HTMLElement),
  flashcard: requireElement('flashcard', HTMLButtonElement),
  frontCharacter: requireElement('front-character', HTMLSpanElement),
  backCharacter: requireElement('back-character', HTMLSpanElement),
  pronunciation: requireElement('pronunciation', HTMLSpanElement),
  meaning: requireElement('meaning', HTMLSpanElement),
  commonExample: requireElement('common-example', HTMLSpanElement),
  translationButton: requireElement('translation-button', HTMLButtonElement),
  commonWordTranslation: requireElement('common-word-translation', HTMLSpanElement),
  progressLabel: requireElement('progress-label', HTMLParagraphElement),
  progressTrack: requireElement('progress-track', HTMLDivElement),
  progressFill: requireElement('progress-fill', HTMLDivElement),
  cancelButton: requireElement('cancel-button', HTMLButtonElement),
  previousButton: requireElement('previous-button', HTMLButtonElement),
  nextButton: requireElement('next-button', HTMLButtonElement),
  completePanel: requireElement('complete-panel', HTMLElement),
  completeMessage: requireElement('complete-message', HTMLParagraphElement),
  anotherSession: requireElement('another-session', HTMLButtonElement),
};

let session: Character[] = [];
let configuration: SessionConfiguration = {
  script: 'simplified',
  difficulty: 'beginner',
  count: 300,
};
let currentIndex = 0;
let isFlipped = false;
let isCommonWordTranslationVisible = false;

const difficultyLabels: Record<CharacterDifficulty, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

function isCharacterDifficulty(value: string): value is CharacterDifficulty {
  return value === 'beginner' || value === 'intermediate' || value === 'advanced';
}

function currentCharacter(): Character {
  const character = session[currentIndex];
  if (!character) {
    throw new RangeError('There is no character at the current session position.');
  }
  return character;
}

function renderCard(): void {
  const character = currentCharacter();
  const identicalForms = character.simplified === character.traditional;
  const glyph = configuration.script === 'simplified'
    ? character.simplified
    : character.traditional;
  const pronunciationLabel = configuration.script === 'simplified' ? 'Pinyin' : 'Jyutping';
  const pronunciation = configuration.script === 'simplified'
    ? character.pinyin
    : character.jyutping;
  const example = configuration.script === 'simplified'
    ? character.example.simplified
    : character.example.traditional;

  elements.frontCharacter.textContent = glyph;
  elements.backCharacter.textContent = glyph;
  elements.pronunciation.textContent = `${pronunciationLabel}: ${pronunciation}`;
  elements.meaning.textContent = character.meaning;
  elements.commonExample.textContent =
    `Common word: ${example} · Pinyin: ${character.example.pinyin}`;
  elements.commonWordTranslation.textContent = character.meaning;
  elements.commonWordTranslation.hidden = !isCommonWordTranslationVisible;
  elements.translationButton.textContent = isCommonWordTranslationVisible
    ? 'Hide English translation '
    : 'Reveal English translation ';
  elements.translationButton.setAttribute(
    'aria-expanded',
    String(isCommonWordTranslationVisible),
  );
  elements.flashcard.classList.toggle('is-flipped', isFlipped);
  elements.flashcard.classList.toggle('has-identical-forms', identicalForms);
  elements.flashcard.setAttribute('aria-pressed', String(isFlipped));
  elements.flashcard.setAttribute(
    'aria-label',
    isFlipped
      ? `${glyph}. ${pronunciationLabel}: ${pronunciation}. Meaning: ${character.meaning}. Common word: ${example}. Pinyin: ${character.example.pinyin}. ${identicalForms ? 'Simplified and Traditional forms are identical. ' : ''}Hide details.`
      : `${glyph}. ${identicalForms ? 'Simplified and Traditional forms are identical. ' : ''}Reveal pronunciation and meaning.`,
  );

  elements.progressLabel.textContent =
    `${difficultyLabels[configuration.difficulty]} · ${currentIndex + 1} of ${session.length}`;
  elements.progressTrack.setAttribute('aria-valuemax', String(session.length));
  elements.progressTrack.setAttribute('aria-valuenow', String(currentIndex + 1));
  elements.progressFill.style.width = `${((currentIndex + 1) / session.length) * 100}%`;
  elements.previousButton.disabled = currentIndex === 0;
  elements.nextButton.textContent =
    currentIndex === session.length - 1 ? 'Finish session' : 'Next';
}

function showSetup(): void {
  elements.setupPanel.hidden = false;
  elements.studyPanel.hidden = true;
  elements.completePanel.hidden = true;
  elements.startButton.focus();
}

function cancelSession(): void {
  session = [];
  currentIndex = 0;
  isFlipped = false;
  isCommonWordTranslationVisible = false;
  showSetup();
}

function startSession(): void {
  const selectedDifficulty = elements.difficultySelect.value;
  if (!isCharacterDifficulty(selectedDifficulty)) {
    elements.difficultySelect.setCustomValidity('Choose a difficulty level.');
    elements.difficultySelect.reportValidity();
    return;
  }
  elements.difficultySelect.setCustomValidity('');

  const selectedCharacters = characterDecks[selectedDifficulty];
  const count = elements.countInput.valueAsNumber;
  if (!Number.isInteger(count) || count < 1 || count > selectedCharacters.length) {
    elements.countInput.setCustomValidity('Enter a whole number from 1 to 300.');
    elements.countInput.reportValidity();
    return;
  }
  elements.countInput.setCustomValidity('');

  const script: CharacterScript =
    elements.scriptSelect.value === 'traditional' ? 'traditional' : 'simplified';
  configuration = { script, difficulty: selectedDifficulty, count };
  session = selectSessionCharacters(selectedCharacters, count);
  currentIndex = 0;
  isFlipped = false;
  isCommonWordTranslationVisible = false;
  elements.setupPanel.hidden = true;
  elements.completePanel.hidden = true;
  elements.studyPanel.hidden = false;
  renderCard();
  elements.flashcard.focus();
}

function flipCard(): void {
  isFlipped = !isFlipped;
  renderCard();
}

function toggleCommonWordTranslation(): void {
  isCommonWordTranslationVisible = !isCommonWordTranslationVisible;
  renderCard();
}

function goToPrevious(): void {
  if (currentIndex === 0) return;
  currentIndex--;
  isFlipped = false;
  isCommonWordTranslationVisible = false;
  renderCard();
}

function goToNext(): void {
  if (currentIndex === session.length - 1) {
    elements.studyPanel.hidden = true;
    elements.completePanel.hidden = false;
    const plural = session.length === 1 ? 'character' : 'characters';
    elements.completeMessage.textContent =
      `You completed ${session.length} ${difficultyLabels[configuration.difficulty]} ${plural}.`;
    elements.anotherSession.focus();
    return;
  }

  currentIndex++;
  isFlipped = false;
  isCommonWordTranslationVisible = false;
  renderCard();
}

elements.setupForm.addEventListener('submit', (event) => {
  event.preventDefault();
  startSession();
});
elements.countInput.addEventListener('input', () => {
  elements.countInput.setCustomValidity('');
});
elements.flashcard.addEventListener('click', flipCard);
elements.translationButton.addEventListener('click', toggleCommonWordTranslation);
elements.cancelButton.addEventListener('click', cancelSession);
elements.previousButton.addEventListener('click', goToPrevious);
elements.nextButton.addEventListener('click', goToNext);
elements.anotherSession.addEventListener('click', showSetup);

document.addEventListener('keydown', (event) => {
  if (
    elements.studyPanel.hidden ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.target instanceof HTMLInputElement ||
    event.target instanceof HTMLSelectElement ||
    event.target instanceof HTMLTextAreaElement
  ) {
    return;
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    goToPrevious();
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    goToNext();
  }
});

