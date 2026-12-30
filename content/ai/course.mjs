const PY = 'the Python course, Stage 1 (variables, functions, lists, dictionaries, files)';
export default {
  headline: 'From your first prompt to your own model',
  intro: 'Learn what AI does and where it fails, use it for real work, build agents that carry out whole tasks, then train a small model yourself. Most practice runs on the page for free.',
  skills: { concepts: 'How AI works', judgment: 'Checking and safe use', prompting: 'Prompting', workflows: 'Working with AI', building: 'Building with models', agents: 'Agents', math: 'Math and data', training: 'Training models' },
  stages: [
    { n: 1, title: 'Using AI well', about: 'What AI is, how to ask, and how to fit it into real work. No code.' },
    { n: 2, title: 'Building with AI', about: 'Call models from code, give them your documents, and build agents that use tools.', needs: PY },
    { n: 3, title: 'How models learn', about: 'The math, the data and the classic methods behind every model.', needs: PY + '. School algebra helps; the rest is taught here' },
    { n: 4, title: 'Your own model', about: 'Build a transformer from nothing, fine-tune an open model, and put it to work.', needs: 'Stage 3 of this course' },
  ],
  categories: [
    { stage: 1, skill: 'concepts', title: 'What AI is and how it works', about: 'Prediction, tokens, training and context, and why a confident answer can be wrong.', weeks: ['What AI is', 'How language models write', 'Where they fail', 'Using them safely'] },
    { stage: 1, skill: 'prompting', title: 'Asking well', about: 'Write requests that get useful answers the first time, and improve the ones that do not.', weeks: ['Clear requests', 'Context and examples', 'Structure and hard tasks', 'Testing and reusing prompts'] },
    { stage: 1, skill: 'workflows', title: 'AI in real work', about: 'Complete workflows for writing, research, data, meetings, support and small business.', weeks: ['Finding the right work', 'Documents and research', 'Data and communication', 'Workflows that last'] },
    { stage: 2, code: true, skill: 'building', title: 'Calling models from code', about: 'Send requests, get structured answers, handle errors, control cost and measure quality.', weeks: ['Requests and messages', 'Structured answers', 'Errors, speed and cost', 'Measuring quality'] },
    { stage: 2, code: true, skill: 'building', title: 'Giving AI your own knowledge', about: 'Embeddings, search and answers that point to their source.', weeks: ['Meaning as numbers', 'Preparing documents', 'Search that finds', 'Answers with sources'] },
    { stage: 2, code: true, skill: 'agents', title: 'Tools and agents', about: 'Let a model look things up and act, one checked step at a time.', weeks: ['Tools', 'The agent loop', 'Planning and memory', 'Limits and approval'] },
    { stage: 2, code: true, skill: 'agents', title: 'Agents in production', about: 'Agents for support, operations, research and code, with logs, tests and a way to stop.', weeks: ['Designing the workflow', 'Several agents together', 'Testing and watching', 'A complete agent project'] },
    { stage: 3, code: true, skill: 'math', title: 'Math and data for machine learning', about: 'Vectors, slopes, chance and clean data, each learned by using it.', weeks: ['Vectors and matrices', 'Slopes and gradients', 'Probability', 'Preparing data'] },
    { stage: 3, code: true, skill: 'training', title: 'Classic machine learning', about: 'Regression, trees, clusters and honest evaluation.', weeks: ['Regression', 'Classification and trees', 'Finding groups', 'A full project'] },
    { stage: 3, code: true, skill: 'training', title: 'Neural networks', about: 'Build one by hand, then train networks that see and read.', weeks: ['Neurons and layers', 'Backpropagation', 'Training well', 'Images and sequences'] },
    { stage: 4, code: true, skill: 'training', title: 'Transformers from scratch', about: 'Write a tokenizer, attention and a small language model, and train it.', weeks: ['Tokenizers', 'Attention', 'The full block', 'Training your model'] },
    { stage: 4, code: true, skill: 'training', title: 'Your model in the world', about: 'Fine-tune an open model on your own data, test it, publish it and keep it healthy.', weeks: ['Data for fine-tuning', 'Fine-tuning', 'Evaluation and safety', 'Release and capstone'] },
  ],
};
