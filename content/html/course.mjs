const S1 = 'Stage 1 of this course', S2 = 'Stage 2 of this course';
export default {
  code: true, lang: 'web',
  headline: 'Build web pages that work for everyone, on any screen',
  intro: 'Write real pages and see them at once, next to your code. The exercises check your page the way a browser sees it, and tell you what is still missing. Nothing to install.',
  skills: { structure: 'HTML and structure', style: 'CSS and layout', script: 'JavaScript', people: 'Access and usability', craft: 'Building and publishing' },
  stages: [
    { n: 1, title: 'HTML', about: 'Text, links, pictures, tables and forms, with the right element for each job.' },
    { n: 2, title: 'CSS', about: 'Color, type, spacing and layouts that fit a phone and a wide screen.', needs: S1 },
    { n: 3, title: 'JavaScript for pages', about: 'The language from the start, then pages that react to people.', needs: S1 + ' and ' + S2 },
    { n: 4, title: 'Complete websites', about: 'Data, access for everyone, speed, publishing, and a site of your own.', needs: 'Stages 1 to 3' },
  ],
  categories: [
    { stage: 1, skill: 'structure', title: 'Pages and text', about: 'Write a page from nothing: headings, paragraphs, lists, links and a sound structure.', weeks: ['Your first page', 'Text and lists', 'Links', 'The structure of a page'] },
    { stage: 1, skill: 'structure', title: 'Pictures, tables and forms', about: 'Add pictures and media, show data in tables, and ask people for input.', weeks: ['Pictures and media', 'Tables', 'Forms', 'Better forms'] },
    { stage: 2, skill: 'style', title: 'CSS from the start', about: 'Choose elements and give them color, type, space and borders.', weeks: ['Selectors and color', 'Type', 'The box', 'How rules compete'] },
    { stage: 2, skill: 'style', title: 'Layout on every screen', about: 'Flexbox, grid and pages that adapt, with motion used with care.', weeks: ['Flexbox', 'Grid', 'Pages that adapt', 'Polish and motion'] },
    { stage: 3, skill: 'script', title: 'JavaScript from the start', about: 'Values, decisions, loops, functions, arrays and objects.', weeks: ['Values and decisions', 'Loops and functions', 'Arrays and objects', 'Finding mistakes'] },
    { stage: 3, skill: 'script', title: 'Pages that react', about: 'Find and change elements, answer clicks and keys, and check forms.', weeks: ['The page as objects', 'Events', 'Showing data', 'Small apps'] },
    { stage: 4, skill: 'people', title: 'Data and people', about: 'Load data, remember choices, and make pages that everyone can use.', weeks: ['Waiting for data', 'Storage and addresses', 'Access for everyone', 'Speed and safety'] },
    { stage: 4, skill: 'craft', title: 'Build and publish', about: 'Organize larger sites, test them, put them online, and finish your own.', weeks: ['Organizing code', 'Components', 'Publishing', 'Capstone project'] },
  ],
};
