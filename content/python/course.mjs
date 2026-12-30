const S1 = 'Stage 1 of this course', S2 = 'Stage 2 of this course';
export default {
  code: true,
  headline: 'From your first line of code to programs people rely on',
  intro: 'Write and run real Python on this page, with nothing to install. Every lesson has code to change, and the exercises test your program and tell you what it got wrong.',
  skills: { basics: 'Core language', data: 'Lists, dictionaries and files', functions: 'Functions and structure', quality: 'Errors, tests and tools', automation: 'Automating work', analysis: 'Data and science', web: 'Web and databases', advanced: 'Advanced Python' },
  stages: [
    { n: 1, title: 'Foundations', about: 'Text, numbers, decisions, loops, functions, files and errors. This is what the AI course asks for.' },
    { n: 2, title: 'Writing good programs', about: 'Larger programs that others can read, test and change.', needs: S1 },
    { n: 3, title: 'Python at work', about: 'Office automation, data analysis, web services, and science, engineering and finance.', needs: S2 },
    { n: 4, title: 'Advanced Python', about: 'How the language works inside, fast programs, and a project of your own from start to release.', needs: S2 + ', and the Stage 3 category closest to your field' },
  ],
  categories: [
    { stage: 1, skill: 'basics', title: 'First programs', about: 'Print, store and change values, ask questions, and make decisions.', weeks: ['Your first programs', 'Working with text', 'Input and numbers', 'Decisions'] },
    { stage: 1, skill: 'data', title: 'Loops and collections', about: 'Keep many values together and repeat work without repeating code.', weeks: ['Lists', 'Loops', 'Dictionaries and sets', 'Putting them together'] },
    { stage: 1, skill: 'functions', title: 'Functions, files and errors', about: 'Build programs from small parts that read files and survive bad input.', weeks: ['Functions', 'When things go wrong', 'Files and modules', 'Small useful tools'] },
    { stage: 2, skill: 'functions', title: 'The standard library', about: 'The tools that come with Python: dates, paths, patterns, counting and more.', weeks: ['Text patterns', 'Dates, paths and folders', 'Handy collections', 'Command-line tools'] },
    { stage: 2, skill: 'functions', title: 'Classes and design', about: 'Model real things in code, and split a program so it stays easy to change.', weeks: ['Classes', 'Special methods and data classes', 'Working together', 'Designing a program'] },
    { stage: 2, skill: 'quality', title: 'Testing, debugging and tools', about: 'Prove that a program works, find faults quickly, and keep its history.', weeks: ['Tests', 'Finding faults', 'Git, environments and packages', 'Clean code and types'] },
    { stage: 3, skill: 'automation', title: 'Automating office work', about: 'Spreadsheets, documents, folders, reports and scheduled jobs.', weeks: ['Files in bulk', 'Spreadsheets', 'Reports and documents', 'Reliable jobs'] },
    { stage: 3, skill: 'analysis', title: 'Data analysis', about: 'Clean, summarize and chart real data, and say honestly what it shows.', weeks: ['Tables', 'Cleaning', 'Summaries and charts', 'A full analysis'] },
    { stage: 3, skill: 'web', title: 'Web services and databases', about: 'Fetch data, store it with SQL, and offer it to others through a service.', weeks: ['SQL and storage', 'Using web services', 'Building a service', 'Safety and release'] },
    { stage: 3, skill: 'analysis', title: 'Science, engineering and finance', about: 'Numerical methods, simulation and models used in real fields.', weeks: ['Arrays and formulas', 'Solving and fitting', 'Simulation', 'Projects by field'] },
    { stage: 4, skill: 'advanced', title: 'Python in depth', about: 'Generators, decorators, context managers, types and concurrency.', weeks: ['Iterators and generators', 'Functions as values', 'How objects work', 'Doing several things at once'] },
    { stage: 4, skill: 'advanced', title: 'Speed, algorithms and release', about: 'Choose the right algorithm, measure, speed up, package and publish.', weeks: ['Algorithms', 'Measuring and speeding up', 'Packaging and release', 'Capstone project'] },
  ],
};
