const S1 = 'Stage 1 of this course', S2 = 'Stage 2 of this course';
export default {
  code: true, lang: 'java',
  headline: 'From your first program to large, well-tested applications',
  intro: 'Write and run real Java on this page, with nothing to install. The editor underlines mistakes while you type and says in plain words what is wrong. The exercises test your program and show what is still missing.',
  skills: { basics: 'Core language', data: 'Arrays and collections', objects: 'Classes and objects', quality: 'Errors, tests and clean code', modern: 'Functions and streams', algorithms: 'Algorithms', systems: 'Concurrency and systems', craft: 'Building applications' },
  stages: [
    { n: 1, title: 'Foundations', about: 'Values, text, decisions, loops, arrays, methods and your first classes.' },
    { n: 2, title: 'Object-oriented Java', about: 'Inheritance, interfaces, records, collections, generics, errors and tests.', needs: S1 },
    { n: 3, title: 'Modern Java', about: 'Lambdas, streams, sealed types, files and dates, and the algorithms behind good programs.', needs: S2 },
    { n: 4, title: 'Professional Java', about: 'Concurrency, memory, databases, web services, tools, architecture, and a large project of your own.', needs: 'Stages 1 to 3' },
  ],
  categories: [
    { stage: 1, skill: 'basics', title: 'First programs', about: 'Print, store and change values, read what the user types, and make decisions.', weeks: ['Your first programs', 'Numbers and text', 'Reading input', 'Decisions'] },
    { stage: 1, skill: 'data', title: 'Loops and arrays', about: 'Repeat work, and keep many values of one kind together.', weeks: ['Loops', 'Loops inside loops', 'Arrays', 'Working through arrays'] },
    { stage: 1, skill: 'objects', title: 'Methods and classes', about: 'Cut programs into methods, and model real things as objects.', weeks: ['Methods', 'Methods working together', 'Your first classes', 'Objects that protect themselves'] },
    { stage: 2, skill: 'objects', title: 'Inheritance, interfaces and records', about: 'Share behavior between classes, promise it with interfaces, and hold data in records and enums.', weeks: ['Inheritance', 'Interfaces', 'Records and enums', 'Designing with classes'] },
    { stage: 2, skill: 'data', title: 'Collections and generics', about: 'Lists, sets, maps and queues, and classes that work for any type.', weeks: ['Lists', 'Sets and maps', 'Generics', 'Choosing a collection'] },
    { stage: 2, skill: 'quality', title: 'Errors, tests and clean code', about: 'Deal with what goes wrong, prove that code works, and keep it readable.', weeks: ['Exceptions', 'Tests', 'Finding faults', 'Clean code'] },
    { stage: 3, skill: 'modern', title: 'Lambdas and streams', about: 'Pass behavior around as a value, and describe work on data step by step.', weeks: ['Lambdas', 'Streams', 'Collecting results', 'Optional and good style'] },
    { stage: 3, skill: 'modern', title: 'Modern types, files and dates', about: 'Sealed types and patterns, text and files, dates and exact numbers.', weeks: ['Sealed types and patterns', 'Text in depth', 'Files', 'Dates, times and money'] },
    { stage: 3, skill: 'algorithms', title: 'Algorithms and data structures', about: 'How sorting, searching, trees, hashing and graphs work, and what they cost.', weeks: ['Cost of an algorithm', 'Sorting and searching', 'Linked structures and trees', 'Graphs and recursion'] },
    { stage: 4, skill: 'systems', title: 'Concurrency and memory', about: 'Do several things at once without damage, and understand the virtual machine.', weeks: ['Threads', 'Sharing safely', 'Executors and futures', 'Memory and speed'] },
    { stage: 4, skill: 'craft', title: 'Databases, web services and tools', about: 'Build tools, SQL from Java, and services that other programs use.', weeks: ['Build tools and libraries', 'Databases', 'Web services', 'A framework'] },
    { stage: 4, skill: 'craft', title: 'Architecture and capstone', about: 'Structure a large application, keep it secure and observable, and build one.', weeks: ['Architecture', 'Security and operations', 'Capstone: design', 'Capstone: build and release'] },
  ],
};
