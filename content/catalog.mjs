// Every course on the site, in the order they are being built. "needs" is shown to learners as a prerequisite.
export const catalog = [
  { id: 'ai', group: 'Technology', title: 'Artificial Intelligence', mark: 'AI', about: 'Start by using AI well, then build agents for real work, and finish by training a model of your own.', needs: 'None for Stage 1. Stage 2 onward needs the Python course, Stage 1. The later math is taught inside this course.' },
  { id: 'python', group: 'Technology', title: 'Python', mark: 'Py', about: 'From your first line of code to automation, data, web services and science.', needs: 'None.' },
  { id: 'html', group: 'Technology', title: 'HTML', mark: '</>', about: 'Build web pages people can use on any device, with the CSS and JavaScript that go with them.', needs: 'None.' },
  { id: 'java', group: 'Technology', title: 'Java', mark: 'Jv', about: 'From first programs to large, well-tested applications.', needs: 'None. The Python course, Stage 1, makes the start easier.' },
  { id: 'security', group: 'Technology', title: 'Ethical Hacking and Security Risk', mark: 'Sec', about: 'Protect systems, test them with permission, and advise companies as a security risk analyst.', needs: 'None. Some exercises in Stage 3 use the Python course, Stage 1.' },
  { id: 'it', group: 'Technology', title: 'IT Expert', mark: 'IT', about: 'From your first look inside a computer to running the technology of a whole company: support, servers, networks, cloud and IT leadership.', needs: 'None.' },
  { id: 'quranic-arabic', group: 'Languages', title: 'Quranic Arabic', mark: 'العربية', lang: 'ar', about: 'Learn to read the Quran and understand it in Arabic, from the first letter to classical commentary.', needs: 'None.' },
  ...[
    ['urdu', 'Urdu', 'اردو', 'ur', 'Reading and writing Nastaliq, everyday talk, then news, prose and poetry.', 'None. Knowing the Arabic letters from Quranic Arabic, Category 1, helps.'],
    ['turkish', 'Turkish', 'Türkçe', 'tr'], ['spanish', 'Spanish', 'Español', 'es'],
    ['japanese', 'Japanese', '日本語', 'ja', 'Kana, kanji, everyday speech and polite forms, up to native reading.'],
    ['italian', 'Italian', 'Italiano', 'it'],
    ['chinese', 'Chinese', '中文', 'zh-Hans', 'Mandarin: tones, pinyin and characters, up to native reading.'],
    ['korean', 'Korean', '한국어', 'ko', 'Hangul first, then everyday speech, levels of politeness and native reading.'],
    ['french', 'French', 'Français', 'fr'],
    ['russian', 'Russian', 'Русский', 'ru', 'Cyrillic first, then cases, verbs of motion and native reading.'],
    ['german', 'German', 'Deutsch', 'de'],
  ].map(([id, title, mark, lang, about, needs]) => ({ id, group: 'Languages', title, mark, lang, about: about ?? 'From the first sounds and phrases to reading, writing and speaking like an educated native speaker.', needs: needs ?? 'None.' })),
];
