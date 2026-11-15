const $ = (id) => document.getElementById(id);
const root = document.documentElement;

// Відновлюємо тему, якщо браузер дозволяє зберігати налаштування.
try {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    root.dataset.theme = savedTheme;
  }
} catch (error) {
  // Сторінка працює і без доступу до локального сховища.
}

function syncThemeButton() {
  $('theme').textContent = root.dataset.theme === 'light' ? '☀️' : '🌙';
}

syncThemeButton();

$('theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';

  try {
    localStorage.setItem('theme', root.dataset.theme);
  } catch (error) {
    // Зміна теми діє до перезавантаження сторінки.
  }

  syncThemeButton();
});

// Для кожного напрямку вказано технології, які можна обрати у формі.
const stacks = {
  'Front-end': ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Vue'],
  'Back-end': ['Python', 'Go', 'JavaScript (Node.js)', 'Java', 'C#', 'PHP', 'Rust'],
  Cybersecurity: [
    'Network Security',
    'Penetration Testing',
    'Cryptography',
    'Incident Response',
    'Malware Analysis',
  ],
  DevOps: ['Docker', 'Kubernetes', 'Linux', 'CI/CD', 'AWS', 'Azure'],
  Mobile: ['Kotlin', 'Swift', 'Flutter', 'React Native'],
  'QA / Тестування': ['Selenium', 'Postman', 'Manual Testing', 'Cypress'],
  'UI/UX Design': ['Figma', 'Adobe XD', 'Photoshop'],
  'AI-розробка': ['Python', 'PyTorch', 'TensorFlow', 'LangChain', 'OpenAI API'],
  'Machine Learning': ['Python', 'Scikit-learn', 'TensorFlow', 'PyTorch', 'SQL'],
};

function createChip(value, checked = false) {
  return `
    <label class="chip">
      <input type="checkbox" value="${value}"${checked ? ' checked' : ''}>
      <span>${value}</span>
    </label>
  `;
}

function getSelectedValues(containerId) {
  return [...$(containerId).querySelectorAll('input:checked')].map((input) => input.value);
}

$('dirs').innerHTML = Object.keys(stacks).map((direction) => createChip(direction)).join('');

// Зберігаємо вже позначені технології, коли список оновлюється.
function renderTechnologies() {
  const previouslySelected = new Set(getSelectedValues('techs'));
  const available = [
    ...new Set(getSelectedValues('dirs').flatMap((direction) => stacks[direction])),
  ];

  $('techs').innerHTML = available.length
    ? available
        .map((technology) => createChip(technology, previouslySelected.has(technology)))
        .join('')
    : '<div class="hint">Спочатку обери хоча б один напрямок</div>';
}

renderTechnologies();
$('dirs').addEventListener('change', renderTechnologies);

function updateNameCount() {
  $('nc').textContent = $('name').value.length;
}

// Прогрес враховує коректність email, а не лише наявність тексту в полі.
const requiredChecks = [
  () => $('name').value.trim() !== '',
  () => $('email').validity.valid,
  () => getSelectedValues('dirs').length > 0,
  () => getSelectedValues('techs').length > 0,
  () => $('lvl').value !== '',
  () => $('agree').checked,
];

function updateProgress() {
  const completed = requiredChecks.filter((check) => check()).length;
  const percentage = Math.round((completed / requiredChecks.length) * 100);

  $('fill').style.width = `${percentage}%`;
  $('pl').textContent = `${percentage}% заповнено`;
}

$('name').addEventListener('input', updateNameCount);
$('form').addEventListener('input', updateProgress);
$('form').addEventListener('change', updateProgress);
updateNameCount();
updateProgress();

// Перед відправленням перевіряємо всі обов’язкові поля.
$('form').addEventListener('submit', async (event) => {
  event.preventDefault();

  const rules = [
    [$('name'), () => $('name').value.trim() !== ''],
    [$('email'), () => $('email').validity.valid],
    [$('dirs'), () => getSelectedValues('dirs').length > 0],
    [$('techs'), () => getSelectedValues('techs').length > 0],
    [$('lvl'), () => $('lvl').value !== ''],
    [$('agree'), () => $('agree').checked],
  ];

  let firstInvalidField = null;
  for (const [field, isValid] of rules) {
    const valid = isValid();
    field.classList.toggle('bad', !valid);

    if (!valid && !firstInvalidField) {
      firstInvalidField = field;
    }
  }

  if (firstInvalidField) {
    firstInvalidField.scrollIntoView({ block: 'center' });
    return;
  }

  const formData = new FormData($('form'));
  formData.set('direction', getSelectedValues('dirs').join(', '));
  formData.set('stack', getSelectedValues('techs').join(', '));

  $('errmsg').textContent = '';
  $('send').disabled = true;
  $('send').textContent = 'Відправлення...';

  try {
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: formData,
    });
    const result = await response.json();

    if (result.success) {
      $('form').style.display = 'none';
      $('ok').style.display = 'block';
      $('ok').scrollIntoView({ block: 'center' });
      return;
    }

    $('errmsg').textContent =
      `Помилка: ${result.message || 'не вдалося надіслати заявку. Спробуй ще раз.'}`;
  } catch (error) {
    $('errmsg').textContent = 'Не вдалося надіслати заявку. Перевір з’єднання та спробуй ще раз.';
  }

  $('send').disabled = false;
  $('send').textContent = 'Завершити реєстрацію';
});
