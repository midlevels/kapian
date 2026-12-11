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
  quizModeInput: requireElement('quiz-mode-input', HTMLInputElement),
  startButton: requireElement('start-button', HTMLButtonElement),
  studyPanel: requireElement('study-panel', HTMLElement),
  quizInterface: requireElement('quiz-interface', HTMLDivElement),
  quizCharacter: requireElement('quiz-character', HTMLDivElement),
  quizPrompt: requireElement('quiz-prompt', HTMLParagraphElement),
  quizChoices: requireElement('quiz-choices', HTMLDivElement),
  quizNextButton: requireElement('quiz-next-button', HTMLButtonElement),
  flashcard: requireElement('flashcard', HTMLButtonElement),
  cardHelp: requireElement('card-help', HTMLParagraphElement),
  keyboardHelp: requireElement('keyboard-help', HTMLParagraphElement),
  frontCharacter: requireElement('front-character', HTMLSpanElement),
  backCharacter: requireElement('back-character', HTMLSpanElement),
  pronunciation: requireElement('pronunciation', HTMLSpanElement),
  meaning: requireElement('meaning', HTMLSpanElement),
  commonExample: requireElement('common-example', HTMLSpanElement),
  identicalFormsHelp: requireElement('identical-forms-help', HTMLParagraphElement),
  progressLabel: requireElement('progress-label', HTMLParagraphElement),
  progressTrack: requireElement('progress-track', HTMLDivElement),
  progressFill: requireElement('progress-fill', HTMLDivElement),
  cancelButton: requireElement('cancel-button', HTMLButtonElement),
  previousButton: requireElement('previous-button', HTMLButtonElement),
  nextButton: requireElement('next-button', HTMLButtonElement),
  completePanel: requireElement('complete-panel', HTMLElement),
  completeMessage: requireElement('complete-message', HTMLParagraphElement),
  quizResult: requireElement('quiz-result', HTMLParagraphElement),
  quizHistory: requireElement('quiz-history', HTMLElement),
  quizHistoryContent: requireElement('quiz-history-content', HTMLDivElement),
  weightedAverage: requireElement('weighted-average', HTMLParagraphElement),
  anotherSession: requireElement('another-session', HTMLButtonElement),
  resetHistoryButton: requireElement('reset-history-button', HTMLButtonElement),
};

let session: Character[] = [];
let configuration: SessionConfiguration = {
  script: 'simplified',
  difficulty: 'beginner',
  count: 300,
};
let currentIndex = 0;
let isFlipped = false;
let isQuizMode = false;
let quizCorrect = 0;
let quizAnswered = false;
let quizChoices: Character[] = [];

interface QuizRecord {
  date: string;
  script: 'S' | 'T';
  difficulty?: CharacterDifficulty;
  questions: number;
  correct: number;
  percentile: number;
}

const quizHistoryStorageKey = 'kapian-quiz-history';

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

function getQuizHistory(): QuizRecord[] {
  const storedHistory = localStorage.getItem(quizHistoryStorageKey);
  if (!storedHistory) return [];

  try {
    const parsedHistory: unknown = JSON.parse(storedHistory);
    if (!Array.isArray(parsedHistory)) {
      throw new TypeError('Quiz history must be an array.');
    }
    return parsedHistory.filter((record): record is QuizRecord => {
      if (!record || typeof record !== 'object') return false;
      const candidate = record as Record<string, unknown>;
      return typeof candidate.date === 'string'
        && (candidate.script === 'S' || candidate.script === 'T')
        && (candidate.difficulty === undefined
          || candidate.difficulty === 'beginner'
          || candidate.difficulty === 'intermediate'
          || candidate.difficulty === 'advanced')
        && typeof candidate.questions === 'number'
        && typeof candidate.correct === 'number'
        && typeof candidate.percentile === 'number';
    });
  } catch (error) {
    console.error('Unable to read quiz history.', error);
    return [];
  }
}

function saveQuizRecord(): QuizRecord {
  const record: QuizRecord = {
    date: new Date().toISOString(),
    script: configuration.script === 'simplified' ? 'S' : 'T',
    difficulty: configuration.difficulty,
    questions: session.length,
    correct: quizCorrect,
    percentile: Math.round((quizCorrect / session.length) * 100),
  };
  const history = [record, ...getQuizHistory()].slice(0, 50);
  localStorage.setItem(quizHistoryStorageKey, JSON.stringify(history));
  return record;
}

function renderQuizHistory(): void {
  const history = getQuizHistory();
  elements.quizHistoryContent.replaceChildren();

  if (history.length === 0) {
    elements.quizHistoryContent.textContent = 'No quizzes completed yet.';
    return;
  }

  const table = document.createElement('table');
  table.className = 'history-table';
  table.innerHTML =
    '<thead><tr><th scope="col">Date</th><th scope="col">Level</th><th scope="col">Script</th><th scope="col">Questions</th><th scope="col">Correct</th><th scope="col">Percentile</th></tr></thead>';
  const body = document.createElement('tbody');
  for (const record of history) {
    const row = document.createElement('tr');
    const date = new Date(record.date);
    const values = [
      Number.isNaN(date.valueOf()) ? record.date : date.toLocaleDateString(),
      record.difficulty ? difficultyLabels[record.difficulty] : 'Legacy',
      record.script,
      String(record.questions),
      String(record.correct),
      `${record.percentile}%`,
    ];
    for (const value of values) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    body.append(row);
  }
  table.append(body);
  elements.quizHistoryContent.append(table);
}

function renderWeightedAverage(): void {
  const history = getQuizHistory();
  const difficultyWeights: Record<CharacterDifficulty, number> = {
    beginner: 1,
    intermediate: 2,
    advanced: 3,
  };
  const weightedQuestions = history.reduce(
    (total, record) => total + record.questions * (record.difficulty ? difficultyWeights[record.difficulty] : 1),
    0,
  );
  const weightedCorrect = history.reduce(
    (total, record) => total + record.correct * (record.difficulty ? difficultyWeights[record.difficulty] : 1),
    0,
  );
  if (weightedQuestions === 0) {
    elements.weightedAverage.hidden = true;
    return;
  }

  const average = Math.round((weightedCorrect / weightedQuestions) * 100);
  elements.weightedAverage.textContent =
    `Weighted average across all quizzes: ${average}% (${weightedCorrect} of ${weightedQuestions} weighted points)`;
  elements.weightedAverage.hidden = false;
}

function resetQuizHistory(): void {
  if (!window.confirm('Reset all saved quiz history? This cannot be undone.')) return;
  localStorage.removeItem(quizHistoryStorageKey);
  if (!elements.completePanel.hidden && isQuizMode) {
    renderQuizHistory();
    renderWeightedAverage();
  }
}

function renderQuiz(): void {
  const character = currentCharacter();
  const glyph = configuration.script === 'simplified'
    ? character.simplified
    : character.traditional;
  const pronunciationLabel = configuration.script === 'simplified' ? 'Pinyin' : 'Jyutping';
  const pronunciation = configuration.script === 'simplified'
    ? character.pinyin
    : character.jyutping;

  elements.quizCharacter.textContent = glyph;
  elements.quizPrompt.textContent = `Choose the ${pronunciationLabel} and English meaning:`;
  elements.quizChoices.replaceChildren();
  for (const [index, choice] of quizChoices.entries()) {
    const choiceRow = document.createElement('div');
    choiceRow.className = 'quiz-choice-row';
    const choiceButton = document.createElement('button');
    choiceButton.className = 'quiz-choice secondary-button';
    choiceButton.type = 'button';
    choiceButton.textContent = `${configuration.script === 'simplified' ? choice.pinyin : choice.jyutping} · ${choice.meaning}`;
    choiceButton.addEventListener('click', () => answerQuiz(index));
    const audioButton = document.createElement('button');
    audioButton.className = 'audio-button secondary-button';
    audioButton.type = 'button';
    audioButton.textContent = '🔊';
    audioButton.setAttribute(
      'aria-label',
      `Play pronunciation for ${configuration.script === 'simplified' ? choice.pinyin : choice.jyutping}`,
    );
    audioButton.title = 'Play pronunciation';
    audioButton.disabled = !('speechSynthesis' in window);
    audioButton.addEventListener('click', (event) => {
      event.stopPropagation();
      speakPronunciation(choice);
    });
    choiceRow.append(choiceButton, audioButton);
    elements.quizChoices.append(choiceRow);
  }
  elements.quizNextButton.hidden = true;
  elements.quizNextButton.textContent =
    currentIndex === session.length - 1 ? 'Finish quiz' : 'Next question';
  elements.progressLabel.textContent =
    `${difficultyLabels[configuration.difficulty]} quiz · ${currentIndex + 1} of ${session.length}`;
  elements.progressTrack.setAttribute('aria-valuemax', String(session.length));
  elements.progressTrack.setAttribute('aria-valuenow', String(currentIndex + 1));
  elements.progressFill.style.width = `${((currentIndex + 1) / session.length) * 100}%`;
}

function speakPronunciation(character: Character): void {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(
    configuration.script === 'simplified' ? character.simplified : character.traditional,
  );
  utterance.lang = configuration.script === 'simplified' ? 'zh-CN' : 'zh-HK';
  window.speechSynthesis.speak(utterance);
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
  elements.flashcard.classList.toggle('is-flipped', isFlipped);
  elements.flashcard.classList.toggle('has-identical-forms', identicalForms);
  elements.identicalFormsHelp.hidden = !identicalForms;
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
  elements.quizResult.hidden = true;
  elements.quizHistory.hidden = true;
  elements.weightedAverage.hidden = true;
  elements.startButton.focus();
}

function cancelSession(): void {
  session = [];
  currentIndex = 0;
  isFlipped = false;
  isQuizMode = false;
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
  isQuizMode = elements.quizModeInput.checked;
  quizCorrect = 0;
  quizAnswered = false;
  elements.setupPanel.hidden = true;
  elements.completePanel.hidden = true;
  elements.studyPanel.hidden = false;
  elements.quizInterface.hidden = !isQuizMode;
  elements.flashcard.hidden = isQuizMode;
  elements.cardHelp.hidden = isQuizMode;
  elements.keyboardHelp.hidden = isQuizMode;
  elements.identicalFormsHelp.hidden = isQuizMode;
  elements.previousButton.hidden = isQuizMode;
  elements.nextButton.hidden = isQuizMode;
  if (isQuizMode) {
    elements.quizChoices.replaceChildren();
    renderQuizQuestion();
    elements.quizChoices.querySelector('button')?.focus();
  } else {
    elements.previousButton.hidden = false;
    elements.nextButton.hidden = false;
    renderCard();
    elements.flashcard.focus();
  }
}

function renderQuizQuestion(): void {
  const selectedCharacters = characterDecks[configuration.difficulty];
  const target = currentCharacter();
  const distractors = selectSessionCharacters(
    selectedCharacters.filter((character) => character !== target),
    4,
  );
  quizChoices = [target, ...distractors].sort(() => Math.random() - 0.5);
  quizAnswered = false;
  renderQuiz();
}

function answerQuiz(choiceIndex: number): void {
  if (quizAnswered) return;
  quizAnswered = true;
  const choiceButtons = Array.from(
    elements.quizChoices.querySelectorAll<HTMLButtonElement>('.quiz-choice'),
  );
  const selectedChoice = quizChoices[choiceIndex];
  const target = currentCharacter();
  if (selectedChoice === target) {
    quizCorrect++;
    choiceButtons[choiceIndex]?.classList.add('quiz-correct');
  } else {
    choiceButtons[choiceIndex]?.classList.add('quiz-incorrect');
    const correctIndex = quizChoices.indexOf(target);
    choiceButtons[correctIndex]?.classList.add('quiz-correct');
  }
  for (const button of choiceButtons) button.disabled = true;
  elements.quizNextButton.hidden = false;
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
  if (isQuizMode) {
    if (!quizAnswered) return;
    if (currentIndex === session.length - 1) {
      finishQuiz();
      return;
    }
    currentIndex++;
    renderQuizQuestion();
    return;
  }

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
  renderCard();
}

function finishQuiz(): void {
  const record = saveQuizRecord();
  elements.studyPanel.hidden = true;
  elements.completePanel.hidden = false;
  elements.completeMessage.textContent =
    `You scored ${record.correct} out of ${record.questions}.`;
  elements.quizResult.textContent = `Percentile grade: ${record.percentile}%`;
  elements.quizResult.hidden = false;
  elements.quizHistory.hidden = false;
  renderQuizHistory();
  renderWeightedAverage();
  elements.anotherSession.focus();
}

elements.setupForm.addEventListener('submit', (event) => {
  event.preventDefault();
  startSession();
});
elements.countInput.addEventListener('input', () => {
  elements.countInput.setCustomValidity('');
});
elements.flashcard.addEventListener('click', flipCard);
elements.quizNextButton.addEventListener('click', goToNext);
elements.cancelButton.addEventListener('click', cancelSession);
elements.previousButton.addEventListener('click', goToPrevious);
elements.nextButton.addEventListener('click', goToNext);
elements.anotherSession.addEventListener('click', showSetup);
elements.resetHistoryButton.addEventListener('click', resetQuizHistory);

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

