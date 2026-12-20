import { industryEn } from '../history/industry'
// Keep source names here. The UI applies aliases after localization.
export const historyEn: Record<string, { title: string; body: string; actor: string }> = {
  ...industryEn,
  // 2017
  transformer: {
    actor: 'Google',
    title: 'Attention Is All You Need',
    body: 'The Transformer uses self-attention and positional encodings to process sequences without recurrence. During training, it can process many positions in parallel.',
  },
  'china-ai-plan': {
    actor: 'China’s State Council',
    title: 'China unveils its next-generation AI development plan',
    body: 'The plan calls for major AI research projects and encourages open-sourcing core technologies. A working prototype gives investors a clearer picture of where the money will go than a budget alone.',
  },
  tensor2tensor: {
    actor: 'Google',
    title: 'Tensor2Tensor helps teams reproduce results',
    body: 'Google shows how to train a Transformer for translation and parsing with its open-source library. Small teams can check their own code against a public implementation.',
  },
  'mixed-precision': {
    actor: 'NVIDIA',
    title: 'Mixed precision cuts training memory use',
    body: 'NVIDIA and Baidu researchers combine FP16 computation with loss scaling and FP32 master weights. Leave room in GPU memory for the master weights and optimizer state.',
  },

  // 2018
  ulmfit: {
    actor: 'fast.ai',
    title: 'ULMFiT adapts a language model to text classification',
    body: 'Researchers fine-tune a pretrained language model by unfreezing one layer at a time. Teams can now build classifiers even when labeled data is scarce.',
  },
  elmo: {
    actor: 'AI2',
    title: 'ELMo gives words context-dependent embeddings',
    body: 'A bidirectional language model gives the same word different representations in different sentences. Include words with multiple meanings in retrieval and question-answering tests.',
  },
  'openai-scholars': {
    actor: 'OpenAI',
    title: 'OpenAI Scholars opens applications',
    body: 'The program offers people from underrepresented groups three months of funding and mentorship for full-time study. To attract junior researchers, show how you’ll help them grow.',
  },
  gdpr: {
    actor: 'European Union',
    title: 'The EU begins applying the GDPR',
    body: 'The General Data Protection Regulation now applies in the EU. Before entering the European market, review training corpora and user logs that contain personal data.',
  },
  gpt: {
    actor: 'OpenAI',
    title: 'The first GPT demonstrates generative pretraining',
    body: 'OpenAI trains a Transformer on large volumes of unlabeled text, then fine-tunes it on small labeled datasets. Several tasks can share the cost of training one base model.',
  },
  sentencepiece: {
    actor: 'Google',
    title: 'SentencePiece learns subwords from raw text',
    body: 'This open-source tokenizer learns subword units directly from sentences. Measure token counts on Chinese samples before estimating how much text will fit and what inference will cost.',
  },
  bert: {
    actor: 'Google',
    title: 'BERT takes a bidirectional approach',
    body: 'BERT reconstructs masked words using context on both sides. For classification and information extraction, teams now have an alternative to autoregressive generation.',
  },

  // 2019
  'transformer-xl': {
    actor: 'Google',
    title: 'Transformer-XL carries state across segments',
    body: 'Segment-level recurrence and relative positional encodings let later segments reuse earlier hidden states. Test long documents for dependencies that cross segment boundaries.',
  },
  'gpt-2': {
    actor: 'OpenAI',
    title: 'OpenAI releases GPT-2 in stages',
    body: 'OpenAI demonstrates a 1.5B-parameter generative model but initially releases only a smaller version. Weigh the risk of misuse when deciding how large a model to share.',
  },
  'sparse-transformer': {
    actor: 'OpenAI',
    title: 'Sparse attention targets longer sequences',
    body: 'In the Sparse Transformer, each position attends to only part of the preceding sequence. As compute costs fall, check that key information can still travel across sparse connections.',
  },
  xlnet: {
    actor: 'Google',
    title: 'XLNet explores permutation language modeling',
    body: 'XLNet varies the order of autoregressive predictions to use context from different directions. Compare pretraining objectives in controlled experiments.',
  },
  'microsoft-openai': {
    actor: 'OpenAI',
    title: 'Microsoft announces a $1B investment in OpenAI',
    body: 'The partners will build supercomputing infrastructure on Azure. When choosing a strategic investor, weigh access to compute against dependence on one cloud provider.',
  },
  roberta: {
    actor: 'Meta',
    title: 'RoBERTa revisits BERT’s training recipe',
    body: 'Facebook AI and the University of Washington find that BERT was undertrained. Match data volume, batch size and training steps before comparing architectures.',
  },
  megatron: {
    actor: 'NVIDIA',
    title: 'Megatron-LM splits work within each layer',
    body: 'Researchers divide matrix operations inside Transformer layers across GPUs. How well training scales also depends on the bandwidth between devices.',
  },
  zero: {
    actor: 'Microsoft',
    title: 'ZeRO cuts duplication across GPUs',
    body: 'Successive stages of ZeRO shard optimizer states, gradients and parameters across GPUs. Larger models fit in memory, but communication costs change too.',
  },
  t5: {
    actor: 'Google',
    title: 'T5 casts every task as text-to-text',
    body: 'Classification, translation and summarization share one text input and output format. When one model serves several tasks, the training data mix affects performance on each.',
  },
  mqa: {
    actor: 'Google',
    title: 'MQA shares keys and values across all query heads',
    body: 'All query heads share one set of keys and values, reducing KV cache traffic during decoding. Check how using fewer KV heads affects generation quality.',
  },

  // 2020
  'scaling-laws': {
    actor: 'OpenAI',
    title: 'Language models exhibit scaling laws',
    body: 'Across the tested range, loss follows power laws with model size, dataset size and compute. Small pilot runs can help estimate the investment needed for the next round.',
  },
  a100: {
    actor: 'NVIDIA',
    title: 'NVIDIA starts shipping A100 GPUs in volume',
    body: 'Ampere introduces Multi-Instance GPU, which splits one A100 into up to seven instances. Teams can serve several small workloads side by side or dedicate the full GPU to training.',
  },
  rag: {
    actor: 'Meta',
    title: 'RAG brings retrieval into text generation',
    body: 'Facebook AI and collaborators link a generative model to a vector index of documents. Updating the index gives the model access to new facts, but retrieval quality can limit results.',
  },
  'gpt-3': {
    actor: 'OpenAI',
    title: 'GPT-3 demonstrates in-context learning',
    body: 'With a few examples in the prompt, the 175B-parameter model can try a new task without updating its weights. Longer prompts raise inference costs.',
  },
  'openai-api': {
    actor: 'OpenAI',
    title: 'OpenAI invites applications for its API beta',
    body: 'Developers can call hosted models through an API. Model providers now have to keep the service available, handle concurrent requests and monitor for abuse.',
  },
  'human-feedback': {
    actor: 'OpenAI',
    title: 'Human preferences guide summarization',
    body: 'Annotators compare two summaries at a time. Researchers use these preferences to fit a reward model and optimize the generation policy, helping summaries better match what readers want.',
  },
  pile: {
    actor: 'EleutherAI',
    title: 'The Pile brings together text from many domains',
    body: 'EleutherAI introduces an 825 GiB collection of English text. Check licensing terms and duplication rates separately for each source in a general-purpose training corpus.',
  },

  // 2021
  clip: {
    actor: 'OpenAI',
    title: 'CLIP learns visual concepts from image-text pairs',
    body: 'Contrastive learning aligns images with text so classes can be described in natural language. The quality of those pairings helps determine how well a multimodal approach will work.',
  },
  switch: {
    actor: 'Google',
    title: 'Switch Transformer simplifies expert routing',
    body: 'In each sparse layer, a token goes to just one expert. This lets teams scale up the parameter count, but uneven routing can overload some devices.',
  },
  glm: {
    actor: 'Tsinghua',
    title: 'GLM fills in blanks autoregressively',
    body: 'Researchers at Tsinghua and the Beijing Academy of Artificial Intelligence train GLM on both comprehension and generation by having it fill in masked spans one token at a time.',
  },
  'anthropic-a': {
    actor: 'Anthropic',
    title: 'Anthropic raises $124M in Series A funding',
    body: 'The new company focuses on reliability, interpretability and steerability. AI safety research is beginning to attract dedicated funding and talent.',
  },
  lora: {
    actor: 'Microsoft',
    title: 'LoRA adapts models with low-rank updates',
    body: 'Freezing the base model and training only the added low-rank matrices cuts the number of trainable parameters and optimizer overhead. Multiple clients can share the same base weights.',
  },
  codex: {
    actor: 'OpenAI',
    title: 'OpenAI opens the Codex beta for code generation',
    body: 'Trained on natural language and source code, Codex turns instructions into programs. Run executable tests to measure the quality of the code you deliver.',
  },
  flan: {
    actor: 'Google',
    title: 'FLAN combines tasks for instruction tuning',
    body: 'Researchers express many tasks as natural language instructions and fine-tune on them together. Hold out entire tasks for evaluation to see how well the model transfers.',
  },
  pipl: {
    actor: 'China’s NPC Standing Committee',
    title: 'China’s Personal Information Protection Law takes effect',
    body: 'Where the law applies, collect only the personal information necessary for the stated purpose. Review both training datasets and customer support logs.',
  },
  gopher: {
    actor: 'Google',
    title: 'DeepMind reports results from Gopher',
    body: 'As DeepMind scales up to 280B parameters, gains vary across tasks. Check the results for your target task before committing to another training run.',
  },

  // 2022
  instructgpt: {
    actor: 'OpenAI',
    title: 'InstructGPT learns to follow instructions',
    body: 'The team starts with supervised fine-tuning on demonstrations, then uses preference rankings and reinforcement learning. Score adherence to customer instructions separately.',
  },
  h100: {
    actor: 'NVIDIA',
    title: 'The H100 introduces the Transformer Engine',
    body: 'NVIDIA unveils the Hopper architecture with FP8 support for select operations. When evaluating new GPUs, check whether your training kernels can take advantage of lower precision.',
  },
  chinchilla: {
    actor: 'Google',
    title: 'Chinchilla rebalances the compute budget',
    body: 'With roughly the same compute, DeepMind outperforms Gopher by training a smaller model on more data. When adding parameters, budget for more training tokens too.',
  },
  opt: {
    actor: 'Meta',
    title: 'Meta details how it trained OPT',
    body: 'Meta publishes training details for the OPT family and lets researchers request access to the 175B-parameter model. Check the license before commercial use.',
  },
  flashattention: {
    actor: 'Stanford',
    title: 'FlashAttention cuts GPU memory traffic',
    body: 'Tiling reduces data transfers between HBM and on-chip SRAM while keeping attention exact. The compute cost of dense attention still grows with the square of sequence length.',
  },
  bloom: {
    actor: 'BigScience',
    title: 'A multilingual collaboration releases BLOOM',
    body: 'Teams across institutions release a 176B-parameter model covering 46 natural languages and 13 programming languages. Multilingual products now have a public point of comparison.',
  },
  'glm-130b': {
    actor: 'Zhipu',
    title: 'GLM-130B debuts in Chinese and English',
    body: 'Tsinghua and Zhipu present a dense, bidirectional 130B model. Chinese and English each account for roughly half the training tokens. Deployment requires multiple GPUs.',
  },
  whisper: {
    actor: 'OpenAI',
    title: 'OpenAI releases Whisper for speech recognition',
    body: 'The multilingual speech recognition and translation model is available for download. For meeting assistants, test transcription and summarization separately to pinpoint the source of errors.',
  },
  'bis-2022': {
    actor: 'U.S. BIS',
    title: 'U.S. announces advanced computing export controls',
    body: 'The rules phase in controls on exports of certain advanced chips and semiconductor manufacturing equipment to China. Check model numbers, destinations and delivery dates for cross-border orders.',
  },
  chatgpt: {
    actor: 'OpenAI',
    title: 'ChatGPT launches as a research preview',
    body: 'The public can try the GPT-3.5 chat product and give feedback directly. Follow-up questions lengthen the context, and even free users consume inference capacity.',
  },
  'constitutional-ai': {
    actor: 'Anthropic',
    title: 'Constitutional AI uses principles to guide feedback',
    body: 'The model critiques and revises answers against a set of principles, then learns from AI feedback to improve its policy. Test for harmful outputs and for refusals of harmless requests.',
  },

  // 2023
  llama: {
    actor: 'Meta',
    title: 'Researchers can request access to LLaMA',
    body: 'The first LLaMA family tops out at 65B parameters under a noncommercial research license. Access to the weights alone does not permit deployment for paying customers.',
  },
  'gpt-35-turbo': {
    actor: 'OpenAI',
    title: 'GPT-3.5 Turbo comes to the API',
    body: 'The chat API organizes input into messages with assigned roles and launches at $0.002 per 1K tokens. Third-party developers can more easily add chat to their products.',
  },
  claude: {
    actor: 'Anthropic',
    title: 'Claude and Claude Instant debut',
    body: 'Anthropic offers a high-performance assistant and a lighter, faster version through chat and an API. Providers can offer different prices for different latency targets.',
  },
  'gpt-4': {
    actor: 'OpenAI',
    title: 'GPT-4 demonstrates image and text input',
    body: 'OpenAI shows a model that reads images and text together and responds in text. Tests of document question answering now need to cover charts and page layouts.',
  },
  chatglm: {
    actor: 'Zhipu',
    title: 'ChatGLM-6B makes local chat more accessible',
    body: 'Zhipu releases a bilingual chat model in the 6B class. Quantization lets it run in about 6 GB of GPU memory, though long conversations still need room for the KV cache.',
  },
  'google-deepmind': {
    actor: 'Google',
    title: 'Google brings two research teams together',
    body: 'Google announces a merger of its Brain team and DeepMind. When recruiting researchers, access to compute and opportunities to collaborate matter alongside pay.',
  },
  gqa: {
    actor: 'Google',
    title: 'GQA shares keys and values within groups',
    body: 'Each group of query heads shares one key head and one value head. At fixed precision and head dimension, varying the KV head count changes cache size and the speed–quality trade-off.',
  },
  dpo: {
    actor: 'Stanford',
    title: 'DPO learns directly from preference pairs',
    body: 'DPO turns paired preferences into a classification objective, eliminating separate reward model training and online sampling. The quality of the preference data still matters.',
  },
  pagedattention: {
    actor: 'vLLM',
    title: 'PagedAttention manages the KV cache in blocks',
    body: 'vLLM stores the KV cache in noncontiguous GPU memory blocks to reduce fragmentation and allow prefix sharing. Concurrency gains depend on request length and prefix reuse.',
  },
  chatglm2: {
    actor: 'Zhipu',
    title: 'ChatGLM2-6B makes multi-turn chat more efficient',
    body: 'Multi-query attention shrinks the KV cache. Training on dialogue with a causal mask lets the model reuse cached context across turns, so GPUs with less memory can handle longer chats.',
  },
  'claude-2': {
    actor: 'Anthropic',
    title: 'Claude 2 accepts 100K-token prompts',
    body: 'A prompt can hold up to 100K tokens, enough to summarize a whole book. Measure time to first token separately from the cost of reprocessing the same text.',
  },
  'llama-2': {
    actor: 'Meta',
    title: 'Llama 2 permits commercial use under license',
    body: 'Meta and Microsoft bring Llama 2 to Azure. Customers who meet the license terms can also host it themselves, so proprietary API providers need to justify their premium.',
  },
  qwen: {
    actor: 'Alibaba',
    title: 'Alibaba releases Qwen-7B weights',
    body: 'The Qwen documentation lists 2.4T training tokens for Qwen-7B. Teams evaluating local deployment can add this compact Chinese language model to their shortlist.',
  },
  'china-genai': {
    actor: 'China’s CAC and six other agencies',
    title: 'China’s interim generative AI rules take effect',
    body: 'The rules cover training data sources and personal information for generative AI services offered to the public in China. Distinguish public services from internal R&D first.',
  },
  'mistral-7b': {
    actor: 'Mistral',
    title: 'Mistral 7B combines GQA with sliding windows',
    body: 'Each layer attends only to the latest 4,096 hidden states, limiting how much KV data it must retain. Stacking layers lets information travel farther.',
  },
  kimi: {
    actor: 'Moonshot',
    title: 'Kimi Chat focuses on long documents',
    body: 'At launch, Kimi Chat accepts about 200,000 Chinese characters. Character counts differ from token counts, so run the actual tokenizer before estimating cache requirements.',
  },
  'bis-2023': {
    actor: 'U.S. BIS',
    title: 'U.S. revises advanced computing export rules',
    body: 'The U.S. updates which advanced chips and related equipment fall under export controls. Earlier quotes may no longer reflect the terms suppliers can offer at delivery.',
  },
  chatglm3: {
    actor: 'Zhipu',
    title: 'ChatGLM3-6B adds tool calling',
    body: 'A new prompt format supports function calls and a code interpreter. Once you connect external tools, track malformed arguments and failed calls.',
  },
  'gpt-4-turbo': {
    actor: 'OpenAI',
    title: 'GPT-4 Turbo cuts prices and expands context to 128K',
    body: 'At its developer conference, OpenAI unveils a long-context model with lower input and output rates. For whole documents, compare the cost of the long prompt with that of the short reply.',
  },
  'claude-21': {
    actor: 'Anthropic',
    title: 'Claude 2.1 expands its context window to 200K',
    body: 'The update supports 200K tokens of context and introduces tool calling in beta. When connecting enterprise documents, verify that citations lead to the right passages.',
  },
  'deepseek-67b': {
    actor: 'DeepSeek',
    title: 'DeepSeek LLM 67B debuts with open weights',
    body: 'The general-purpose Chinese-English model comes in base and chat versions with open weights. Decide whether you need continued pretraining or chat tuning for end users.',
  },
  gemini: {
    actor: 'Google',
    title: 'Gemini debuts in three sizes',
    body: 'Google unveils Ultra, Pro and Nano, a family of natively multimodal models. Teams can choose a size to suit on-device use, cloud deployment or particularly demanding tasks.',
  },
  mixtral: {
    actor: 'Mistral',
    title: 'Mistral releases Mixtral 8×7B weights',
    body: 'This sparse MoE selects two of eight experts per token in each layer. Activating only some parameters saves compute, but deployment still requires storage for all eight experts.',
  },

  // 2024
  'deepseek-llm': {
    actor: 'DeepSeek',
    title: 'DeepSeek LLM revisits scaling laws',
    body: 'The team reports scaling experiments with 7B and 67B models trained on Chinese and English text. Check your own data distribution before estimating the optimal model size.',
  },
  'glm-4': {
    actor: 'Zhipu',
    title: 'GLM-4 adds browsing and code execution',
    body: 'GLM-4 has a 128K-token context window and can call a browser, code interpreter or image generator as needed. Tool integration is becoming a competitive advantage.',
  },
  'gemini-15': {
    actor: 'Google',
    title: 'Gemini 1.5 Pro tests a 1M-token window',
    body: 'Google invites select developers and enterprise customers to test context windows of up to one million tokens. For long documents, track both retrieval accuracy and time to first token.',
  },
  'claude-3': {
    actor: 'Anthropic',
    title: 'Claude 3 comes in three tiers',
    body: 'Haiku, Sonnet and Opus offer different balances of speed and capability. Calculate the cost per task separately for batch classification and complex reasoning.',
  },
  'kimi-2m': {
    actor: 'Moonshot',
    title: 'Kimi begins a 2M-character closed beta',
    body: 'Moonshot announces a context window of two million Chinese characters and starts private testing. Estimate compute needs separately for one long document and for reliable service at peak demand.',
  },
  'microsoft-ai': {
    actor: 'Microsoft',
    title: 'Microsoft forms a consumer AI division',
    body: 'Microsoft hires another team’s leader and chief scientist for its new consumer AI division. Even startups need to prepare people to step into key roles.',
  },
  'deepseek-v2': {
    actor: 'DeepSeek',
    title: 'DeepSeek-V2 compresses the KV cache with MLA',
    body: 'Multi-head Latent Attention caches low-dimensional latent vectors. The team reports a 93.3% reduction in KV cache size relative to DeepSeek 67B. Savings depend on the architecture.',
  },
  'gpt-4o': {
    actor: 'OpenAI',
    title: 'GPT-4o demonstrates real-time multimodal interaction',
    body: 'GPT-4o processes audio, images and text together. For voice products, track accuracy and the delay between the end of a user’s speech and the start of the reply.',
  },
  'glm-4-9b': {
    actor: 'Zhipu',
    title: 'Zhipu releases weights for the GLM-4-9B family',
    body: 'The 9B model family includes chat and vision variants. Small teams can compare local inference with pay-as-you-go services.',
  },
  'claude-35': {
    actor: 'Anthropic',
    title: 'Claude 3.5 Sonnet launches in the cloud',
    body: 'The model is available via API and cloud platforms for code conversion, workflow automation and customer support. How existing customers connect affects their migration costs.',
  },
  mooncake: {
    actor: 'Moonshot',
    title: 'Mooncake separates prefill and decoding',
    body: 'Kimi’s inference system runs prefill and decoding on separate clusters and stores the KV cache in host memory and on SSDs. Cache hit rates and transfer speeds between machines both matter.',
  },
  'gpt-4o-mini': {
    actor: 'OpenAI',
    title: 'GPT-4o mini cuts high-volume inference prices',
    body: 'Launch prices are $0.15 per million input tokens and $0.60 per million output tokens. Route frequent, simple requests separately and track their costs.',
  },
  'llama-31': {
    actor: 'Meta',
    title: 'Meta releases Llama 3.1 405B weights',
    body: 'Llama 3.1 extends context to 128K tokens and adds a 405B model. Enterprises can host it themselves if they have enough GPU memory and a budget for maintenance.',
  },
  'eu-ai-act': {
    actor: 'European Union',
    title: 'The EU AI Act enters into force',
    body: 'Requirements vary by risk and use case, with specific obligations taking effect in stages. Set aside staff time for documentation and evaluation before entering the European market.',
  },
  'deepseek-disk-cache': {
    actor: 'DeepSeek',
    title: 'DeepSeek API adds disk-based context caching',
    body: 'Prompt prefixes that match from the first token can reuse cached computation at a lower price. Place frequently changing content at the end to improve the hit rate.',
  },
  'deepseek-v25': {
    actor: 'DeepSeek',
    title: 'DeepSeek-V2.5 unifies chat and coding',
    body: 'DeepSeek merges its general chat and coding models into one release. Run separate regression tests for both tasks even when a single service handles them.',
  },
  o1: {
    actor: 'OpenAI',
    title: 'o1-preview reasons longer before answering',
    body: 'OpenAI previews a reasoning model that takes more time to work through complex problems. Compute per problem solved becomes a more important metric.',
  },
  'claude-computer': {
    actor: 'Anthropic',
    title: 'Claude 3.5 Sonnet adds computer use in beta',
    body: 'Developers can let the updated model view the screen and control the mouse and keyboard. Interface changes and missteps make rollback and human confirmation more important.',
  },
  'qwen25-coder': {
    actor: 'Alibaba',
    title: 'Qwen2.5-Coder now spans six sizes',
    body: 'The coding models range from 0.5B to 32B parameters. Pick a lightweight model for in-editor completions and a more capable one for fixes that span files.',
  },
  mcp: {
    actor: 'Anthropic',
    title: 'MCP standardizes access to tools and data',
    body: 'Anthropic releases the open Model Context Protocol so assistants can share connectors for data and tools. Enterprise deployments still need access controls and auditing.',
  },
  'o1-pro': {
    actor: 'OpenAI',
    title: 'OpenAI adds o1 pro mode to ChatGPT Pro',
    body: 'The $200-a-month plan includes o1 pro mode, which uses more compute. Even at premium prices, budget for heavy users who may consume more than expected.',
  },
  'deepseek-v3': {
    actor: 'DeepSeek',
    title: 'DeepSeek-V3 scales a sparse model to 671B',
    body: 'V3 activates 37B of its 671B parameters per token. Use the active count to estimate compute and the full count to budget for weight storage.',
  },

  // 2025
  'kimi-k15': {
    actor: 'Moonshot',
    title: 'Kimi K1.5 scales up reinforcement learning',
    body: 'Moonshot extends context to 128K tokens during reinforcement learning for multimodal reasoning. Budget for sampling time and verification costs when training on long reasoning traces.',
  },
  'deepseek-r1': {
    actor: 'DeepSeek',
    title: 'DeepSeek-R1 launches with six distilled models',
    body: 'DeepSeek uses reinforcement learning to train R1 and releases weights for R1 and six distilled models. Smaller models learn from R1’s reasoning traces, easing deployment.',
  },
  'o3-mini': {
    actor: 'OpenAI',
    title: 'o3-mini offers three levels of reasoning effort',
    body: 'Developers can set reasoning effort to low, medium or high for each request. Answering simple questions quickly frees up compute for harder ones.',
  },
  moba: {
    actor: 'Moonshot',
    title: 'MoBA selects attention blocks dynamically',
    body: 'MoBA splits long sequences into blocks and lets each query select the relevant ones. Weigh the compute savings on long inputs against the risk of missing key information.',
  },
  'claude-37': {
    actor: 'Anthropic',
    title: 'Claude 3.7 and Claude Code debut',
    body: 'Claude 3.7 Sonnet lets developers set a thinking budget. Claude Code enters limited preview in the terminal, where a single bug fix can take several rounds of tool calls.',
  },
  'gpt-45': {
    actor: 'OpenAI',
    title: 'GPT-4.5 enters research preview',
    body: 'OpenAI scales up unsupervised learning and post-training. Teams can spend more on knowledge acquisition during training or on extra compute for each answer.',
  },
  'gemini-25': {
    actor: 'Google',
    title: 'Gemini 2.5 Pro launches as an experimental model',
    body: 'Google introduces a thinking model for complex reasoning and coding. Give comparable services the same time and cost limits when testing them.',
  },
  'llama-4': {
    actor: 'Meta',
    title: 'Llama 4 brings sparse experts to multimodal tasks',
    body: 'Scout and Maverick each activate about 17B parameters, but their expert counts differ by a factor of eight. Deployment requirements can vary even when active parameter counts match.',
  },
  'gpt-41': {
    actor: 'OpenAI',
    title: 'GPT-4.1 launches first on the API',
    body: 'The standard, mini and nano models all support up to 1M tokens of context. Choose a model by task difficulty and keep the same input format across all three.',
  },
  'o3-o4': {
    actor: 'OpenAI',
    title: 'o3 and o4-mini learn when to use tools',
    body: 'The reasoning models learn when to search, run code or use other tools. Report evaluation results separately for unaided and tool-assisted answers.',
  },
  qwen3: {
    actor: 'Alibaba',
    title: 'Qwen3 switches between quick answers and thinking',
    body: 'Alibaba releases both dense and MoE models with an optional thinking mode. Reserving the reasoning budget for harder tasks cuts wait times for simple requests.',
  },
  'claude-4': {
    actor: 'Anthropic',
    title: 'Claude 4 improves coding and tool use',
    body: 'Opus 4 and Sonnet 4 target complex coding and agent workflows. On long tasks, track how often agents fail partway through and how often people take over.',
  },
  'deepseek-r1-0528': {
    actor: 'DeepSeek',
    title: 'DeepSeek-R1-0528 improves complex reasoning',
    body: 'DeepSeek notes that the update may use more tokens on complex tasks. Even at the same list price per token, the cost per answer varies with output length.',
  },
  'kimi-k2': {
    actor: 'Moonshot',
    title: 'Kimi K2 uses MuonClip to stabilize training',
    body: 'This open-weight sparse model uses MuonClip to curb spikes in attention scores. Large training runs need a budget for numerical divergence and rollbacks.',
  },
  'glm-45': {
    actor: 'Zhipu',
    title: 'GLM-4.5 targets coding agents',
    body: 'The new models handle coding and multistep tasks within existing coding assistant frameworks. Developers can switch the underlying model and keep their familiar tools.',
  },
  'opus-41': {
    actor: 'Anthropic',
    title: 'Claude Opus 4.1 keeps Opus 4 pricing',
    body: 'The update focuses on agent workflows, real-world coding and reasoning at the same rates as Opus 4. Customers may expect more from models on the same budget.',
  },
  'gpt-5': {
    actor: 'OpenAI',
    title: 'GPT-5 uses a router to select models',
    body: 'GPT-5 routes questions to a fast model or a deep reasoning model. The cheaper model can frustrate users on hard questions, while the costlier one erodes gross margins on easy ones.',
  },
  'deepseek-v31': {
    actor: 'DeepSeek',
    title: 'DeepSeek-V3.1 combines thinking and quick replies',
    body: 'A single model supports thinking and non-thinking modes. Set each mode to match the different latency targets for routine support queries and complex analysis.',
  },
  'china-labels': {
    actor: 'China’s CAC and other agencies',
    title: 'China’s AI content labeling rules take effect',
    body: 'The rules distinguish explicit and implicit labels for AI-generated or synthetic content. For each format, covered services must check labels on screen, in exported files and in metadata.',
  },
  'deepseek-v32-exp': {
    actor: 'DeepSeek',
    title: 'DeepSeek-V3.2-Exp tests DSA',
    body: 'Fine-grained sparse attention reduces compute for long contexts. DeepSeek also cuts API prices, so providers need to recalculate gross margins on long-context plans.',
  },
  'sonnet-45': {
    actor: 'Anthropic',
    title: 'Claude Sonnet 4.5 improves support for long tasks',
    body: 'The model launches alongside new context management features. How well an agent retains key details over many turns can determine the quality of its final work.',
  },
  'glm-46': {
    actor: 'Zhipu',
    title: 'GLM-4.6 expands its context window to 200K tokens',
    body: 'The model can call tools while reasoning and take in more code and execution results. Loading an entire project into context may increase time to first token.',
  },
  'kimi-k2-thinking': {
    actor: 'Moonshot',
    title: 'Kimi K2 Thinking expands tool use',
    body: 'The model spends more tokens on reasoning and makes more tool calls at inference time. Waiting on slow tools can take longer than decoding the model’s output.',
  },
  'gpt-51': {
    actor: 'OpenAI',
    title: 'GPT-5.1 Instant tests adaptive reasoning',
    body: 'The model decides whether to think before answering based on question difficulty. Measure throughput on simple requests separately from accuracy on hard ones.',
  },
  'gemini-3': {
    actor: 'Google',
    title: 'Gemini 3 joins the Antigravity agent platform',
    body: 'Google launches the Antigravity development environment with Gemini 3 built in. Model providers are competing to make their tools the first place developers turn to write code.',
  },
  'opus-45': {
    actor: 'Anthropic',
    title: 'Claude Opus 4.5 focuses on multi-agent coordination',
    body: 'Anthropic shows a lead model coordinating several subtasks. Running them in parallel can shorten some jobs but requires more concurrent inference capacity.',
  },
  'deepseek-v32': {
    actor: 'DeepSeek',
    title: 'DeepSeek-V3.2 brings reasoning to tool workflows',
    body: 'The standard model can keep reasoning as it calls tools. DeepSeek also announces Speciale for more demanding reasoning tasks. Check each version’s tool support before choosing one.',
  },
  'mistral-3': {
    actor: 'Mistral',
    title: 'Mistral 3 spans edge and cloud deployments',
    body: 'The family ranges from lightweight Ministral models to Large 3, with 675B total and 41B active parameters. All use the Apache 2.0 license, giving teams more options for private deployment.',
  },
  'gpt-52': {
    actor: 'OpenAI',
    title: 'GPT-5.2 targets professional knowledge work',
    body: 'Demos and evaluations cover spreadsheets, presentations and multistep projects. Enterprise customers are starting to compare models by the finished work they can deliver.',
  },
  'glm-47': {
    actor: 'Zhipu',
    title: 'GLM-4.7 improves front-end and long-form code generation',
    body: 'The update focuses on end-to-end coding tasks. When evaluating generated front ends, check that the code compiles and test the interactions in a browser.',
  },

  // 2026
  'kimi-k25': {
    actor: 'Moonshot',
    title: 'Kimi K2.5 combines vision with multi-agent coordination',
    body: 'Moonshot continues pretraining K2 on a mix of images and text. K2.5 can break down tasks and coordinate agents on its own. More concurrent agents raise peak resource demand.',
  },
  'opus-46': {
    actor: 'Anthropic',
    title: 'Opus 4.6 introduces adaptive thinking',
    body: 'The model adjusts how deeply it reasons to suit the task. Developers can also set the effort level. Track both average resource use and tail latency when estimating serving costs.',
  },
  'gpt-53-codex': {
    actor: 'OpenAI',
    title: 'GPT-5.3-Codex takes on a wider range of coding tasks',
    body: 'The new version combines coding, reasoning and tool use to work through longer tasks. The longer it occupies a development environment, the more each delivery costs.',
  },
  'glm-5': {
    actor: 'Zhipu',
    title: 'GLM-5 launches on Zhipu’s platform in China',
    body: 'The new foundation model uses DSA to cut the cost of processing long inputs. Savings add up as the model repeatedly reads code and tool output during long tasks.',
  },
  qwen35: {
    actor: 'Alibaba',
    title: 'Qwen3.5 pairs linear attention with MoE',
    body: 'Alibaba releases open weights for the natively multimodal Qwen3.5-397B-A17B. The hybrid architecture gives teams another inference option. Check kernel and hardware support before deployment.',
  },
  'sonnet-46': {
    actor: 'Anthropic',
    title: 'Claude Sonnet 4.6 tests a 1M-token context window',
    body: 'Sonnet now offers a 1M-token window in beta. As long-context models reach more price tiers, document services need to reassess which model offers the best value.',
  },
  'gpt-54': {
    actor: 'OpenAI',
    title: 'GPT-5.4 adds on-demand tool search',
    body: 'The model supports native computer use, and the API can retrieve tool definitions as needed. Apps with many tools can include fewer tool descriptions in each prompt.',
  },
  'openai-funding': {
    actor: 'OpenAI',
    title: 'OpenAI announces its latest funding round',
    body: 'Investors commit $122B at a post-money valuation of $852B. Track commitments, cash received and company valuation separately.',
  },
  'glm-51': {
    actor: 'Zhipu',
    title: 'GLM-5.1 takes on long coding sessions',
    body: 'Zhipu demonstrates up to eight hours of continuous work. Budget for the runtime environment, retries and human takeovers alongside model fees for each task.',
  },
  'muse-spark': {
    actor: 'Meta',
    title: 'Muse Spark explores parallel reasoning',
    body: 'Meta’s multimodal model can coordinate several agents to solve a problem in parallel. Include the cost of every branch when comparing this approach with a single model.',
  },
  'opus-47': {
    actor: 'Anthropic',
    title: 'Claude Opus 4.7 handles higher-resolution images',
    body: 'The new version preserves finer visual details. For charts and screenshots, measure both small-text recognition accuracy and input cost per image.',
  },
  'kimi-k26': {
    actor: 'Moonshot',
    title: 'Kimi K2.6 tackles long-running coding tasks',
    body: 'Moonshot demonstrates coding across languages, deployment and performance tuning. Test coding tools in a real build environment with repeatable acceptance tests.',
  },
  'gpt-55': {
    actor: 'OpenAI',
    title: 'GPT-5.5 uses fewer tokens on some coding tasks',
    body: 'OpenAI reports that the new model completes the same set of Codex tasks with fewer tokens. Multiply token counts by the corresponding rates to compare costs.',
  },
  'deepseek-v4': {
    actor: 'DeepSeek',
    title: 'DeepSeek-V4 previews a longer context window',
    body: 'V4 combines token compression with sparse attention. Both the Pro and Flash previews support 1M tokens of context, changing how costs scale with input length.',
  },
  'anthropic-h': {
    actor: 'Anthropic',
    title: 'Anthropic closes its Series H',
    body: 'Anthropic raises $65B at a post-money valuation of $965B. Assess the pre-money valuation, new capital and ownership dilution separately.',
  },
  'opus-48': {
    actor: 'Anthropic',
    title: 'Claude Opus 4.8 improves large-scale code migration',
    body: 'Anthropic demonstrates migrations across large codebases and checks the results with existing test suites. Projects without automated tests still need a budget for manual review.',
  },
  'fable-5': {
    actor: 'Anthropic',
    title: 'Anthropic unveils Claude Fable 5 and Mythos 5',
    body: 'Both models target complex knowledge work and coding, but their access terms differ. Before launch, make sure customers can access the version your product uses.',
  },
  'glm-52': {
    actor: 'Zhipu',
    title: 'GLM-5.2 supports a 1M-token context window',
    body: 'The model targets long-running engineering tasks across multiple files. Test the full window by placing key constraints at the beginning, middle and end of the input.',
  },
  'gpt-56': {
    actor: 'OpenAI',
    title: 'GPT-5.6 enters limited preview',
    body: 'Sol targets difficult tasks, Terra handles everyday work and Luna offers low-cost calls. Preview capacity still falls short of what a broad commercial rollout requires.',
  },
  'sonnet-5': {
    actor: 'Anthropic',
    title: 'Claude Sonnet 5 targets deployment at scale',
    body: 'Launch prices are $2 per million input tokens and $10 per million output tokens. High-volume apps need to estimate bills using their actual mix of input and output.',
  },
  'kimi-k3': {
    actor: 'Moonshot',
    title: 'Kimi K3 introduces a new attention architecture',
    body: 'The 2.8T-parameter model adds Kimi Delta Attention and Attention Residuals, with native vision and a 1M-token context window. Check compatibility with your inference stack.',
  },
  'opus-5': {
    actor: 'Anthropic',
    title: 'Claude Opus 5 targets long-running tasks',
    body: 'Opus 5 keeps the same rates as Opus 4.8. Customers can rerun existing tasks to see how the upgrade affects accuracy and average cost.',
  },
  'glm-53': {
    actor: 'Zhipu',
    title: 'GLM-5.3 posts coding gains',
    body: 'Zhipu reports gains on both internal and public coding benchmarks. Rerunning tests on a customer’s own repositories gives a better estimate of the benefits of switching.',
  },
  'glm-53-flash': {
    actor: 'Zhipu',
    title: 'GLM-5.3-Flash combines linear and sparse attention',
    body: 'Zhipu reports lower compute requirements and a smaller KV cache with the hybrid design. The model also accepts interface screenshots directly.',
  },
  'gpt-6': {
    actor: 'OpenAI',
    title: 'GPT-6 Astra takes on multistep work',
    body: 'The model handles complex tasks in coding, research and computer use. A new test is how well it revises its plan when requirements change midway through a long task.',
  },
  'deepseek-v41': {
    actor: 'DeepSeek',
    title: 'DeepSeek-V4.1-Flash adds vision input',
    body: 'DeepSeek adds native multimodal input and revises API prices. For tasks with images and text, compare the costs of using a single endpoint and deploying a separate vision model.',
  },
  'fable-51': {
    actor: 'Anthropic',
    title: 'Claude Fable 5.1 cuts cache read prices',
    body: 'Reading the same context repeatedly now costs less. Agents that reuse project details over many sessions save more than apps that handle one-off questions.',
  },
  'gpt-6-cache': {
    actor: 'OpenAI',
    title: 'GPT-6 adds prompt caching controls',
    body: 'Developers can choose which prompt prefixes to reuse and keep the cache when changing reasoning effort. Where you place fixed system prompts and tool definitions affects the hit rate.',
  },
  'opus-55': {
    actor: 'Anthropic',
    title: 'Claude Opus 5.5 updates coding and office skills',
    body: 'Anthropic reports lower total costs than Opus 5 on typical workloads. Hold task difficulty, tools and success criteria constant to measure actual savings.',
  },
  'sonnet-55': {
    actor: 'Anthropic',
    title: 'Claude Sonnet 5.5 aims for faster turnaround',
    body: 'Anthropic reports that the new version completes typical tasks faster and at lower cost than Sonnet 5. Check the cost per task against your own mix of requests.',
  },
  'gpt-61': {
    actor: 'OpenAI',
    title: 'GPT-6.1 Sol cuts cache read prices again',
    body: 'At launch, cached input costs $0.10 per million tokens. As requests revisit the same codebase, prefix reuse plays a growing role in the bill.',
  },
  'deepseek-v41-1017': {
    actor: 'DeepSeek',
    title: 'DeepSeek-V4.1-Flash adds self-feedback training',
    body: 'The 1017 release uses reinforcement learning with self-feedback to develop entire projects. Test procedures need to cover the finished product as well as individual code snippets.',
  },
  'kimi-k31': {
    actor: 'Moonshot',
    title: 'Kimi K3.1 Pro offers a high-speed tier',
    body: 'Moonshot announces standard and high-speed versions, both with a 1M-token context window. Providers can offer separate service tiers based on response speed for the same model.',
  },
  'fable-52': {
    actor: 'Anthropic',
    title: 'Anthropic unveils Claude Fable 5.2 and Mythos 5.2',
    body: 'Anthropic reports that Fable 5.2 completes complex tasks with fewer tokens at medium reasoning effort. Match effort levels when comparing model versions.',
  },
  'gpt-62': {
    actor: 'OpenAI',
    title: 'GPT-6.2 updates both Astra and Sol',
    body: 'OpenAI reports that the new versions generate fewer tokens on complex tasks. Products that charge by output token need to estimate changes in both costs and revenue per request.',
  },
  'anthropic-ipo': {
    actor: 'Anthropic',
    title: 'Anthropic starts trading under ANT',
    body: 'Class A shares begin trading on Nasdaq after an offering priced at $83 per share. Track the private round’s post-money valuation, IPO proceeds and public market capitalization separately.',
  },
  'glm-54': {
    actor: 'Zhipu',
    title: 'GLM-5.4 reuses layers in a loop',
    body: 'The Loop Transformer runs the same set of layers multiple times. Each pass reuses the weights but still adds to latency.',
  },
  'gpt-63': {
    actor: 'OpenAI',
    title: 'GPT-6.3 Astra adds an extended work mode',
    body: 'Codex and the Responses API can allocate more time to a single request. Long tasks need progress checks, failure recovery and spending limits.',
  },
  'deepseek-v41-1214': {
    actor: 'DeepSeek',
    title: 'DeepSeek speeds up tasks with parallel tool calls',
    body: 'V4.1-Flash-1214 shortens tasks by calling tools in parallel. Track both tokens per second and the total time users wait for results.',
  },
  'gpt-live-12': {
    actor: 'OpenAI',
    title: 'GPT-Live-1.2 introduces full-duplex video',
    body: 'The model keeps processing live video and audio while it speaks. Continuous interaction ties up inference resources, so capacity estimates need to account for session length.',
  },
}
