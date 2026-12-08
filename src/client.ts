import './styles.css';
import { characters } from './characters.js';
import { selectSessionCharacters } from './quiz.js';
import type { Character, CharacterScript, SessionConfiguration } from './types.js';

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
  scriptSelect: requireElement('script-select', HTMLSelectElement),
  countInput: requireElement('count-input', HTMLInputElement),
  startButton: requireElement('start-button', HTMLButtonElement),
  studyPanel: requireElement('study-panel', HTMLElement),
  flashcard: requireElement('flashcard', HTMLButtonElement),
  frontCharacter: requireElement('front-character', HTMLSpanElement),
  backCharacter: requireElement('back-character', HTMLSpanElement),
  pronunciation: requireElement('pronunciation', HTMLSpanElement),
  meaning: requireElement('meaning', HTMLSpanElement),
  progressLabel: requireElement('progress-label', HTMLParagraphElement),
  progressTrack: requireElement('progress-track', HTMLDivElement),
  progressFill: requireElement('progress-fill', HTMLDivElement),
  previousButton: requireElement('previous-button', HTMLButtonElement),
  nextButton: requireElement('next-button', HTMLButtonElement),
  completePanel: requireElement('complete-panel', HTMLElement),
  completeMessage: requireElement('complete-message', HTMLParagraphElement),
  anotherSession: requireElement('another-session', HTMLButtonElement),
};

let session: Character[] = [];
let configuration: SessionConfiguration = { script: 'simplified', count: 300 };
let currentIndex = 0;
let isFlipped = false;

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

  elements.frontCharacter.textContent = glyph;
  elements.backCharacter.textContent = glyph;
  elements.pronunciation.textContent = `${pronunciationLabel}: ${pronunciation}`;
  elements.meaning.textContent = character.meaning;
  elements.flashcard.classList.toggle('is-flipped', isFlipped);
  elements.flashcard.classList.toggle('has-identical-forms', identicalForms);
  elements.flashcard.setAttribute('aria-pressed', String(isFlipped));
  elements.flashcard.setAttribute(
    'aria-label',
    isFlipped
      ? `${glyph}. ${pronunciationLabel}: ${pronunciation}. Meaning: ${character.meaning}. ${identicalForms ? 'Simplified and Traditional forms are identical. ' : ''}Hide details.`
      : `${glyph}. ${identicalForms ? 'Simplified and Traditional forms are identical. ' : ''}Reveal pronunciation and meaning.`,
  );

  elements.progressLabel.textContent = `${currentIndex + 1} of ${session.length}`;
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

function startSession(): void {
  const count = elements.countInput.valueAsNumber;
  if (!Number.isInteger(count) || count < 1 || count > characters.length) {
    elements.countInput.setCustomValidity('Enter a whole number from 1 to 300.');
    elements.countInput.reportValidity();
    return;
  }
  elements.countInput.setCustomValidity('');

  const script: CharacterScript =
    elements.scriptSelect.value === 'traditional' ? 'traditional' : 'simplified';
  configuration = { script, count };
  session = selectSessionCharacters(characters, count);
  currentIndex = 0;
  isFlipped = false;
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

function goToPrevious(): void {
  if (currentIndex === 0) return;
  currentIndex--;
  isFlipped = false;
  renderCard();
}

function goToNext(): void {
  if (currentIndex === session.length - 1) {
    elements.studyPanel.hidden = true;
    elements.completePanel.hidden = false;
    elements.completeMessage.textContent =
      `You studied all ${session.length} ${session.length === 1 ? 'character' : 'characters'}.`;
    elements.anotherSession.focus();
    return;
  }

  currentIndex++;
  isFlipped = false;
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

