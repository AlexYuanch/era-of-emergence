import { trackOf, type Track } from './atlas'
import { history, type Milestone } from './index'

// Each theme is a reading order, not a claim of direct influence or a prerequisite tree.
// Rows reuse the original publication date, citation and launch rules.
export type Timeline = {
  id: string
  zh: string
  en: string
  records: Milestone[]
}
function series(id: string, zh: string, en: string, ids: string): Timeline {
  const chosen = new Set(ids.split(' '))
  const records = history.filter(item => chosen.has(item.id))
  if (records.length !== chosen.size) throw new Error('Unknown event in ' + id)
  return { id, zh, en, records }
}
function category(id: Track, zh: string, en: string): Timeline {
  return { id, zh, en, records: history.filter(item => trackOf(item) === id) }
}

export const timelines: Timeline[] = [
  series(
    'attention',
    '注意力与长上下文',
    'Attention & context',
    'transformer transformer-xl sparse-transformer mqa reformer longformer bigbird roformer alibi flashattention gqa flash2 ulysses deepseek-v2 flash3 nsa moba kimi-linear deepseek-v32-exp deepseek-v4',
  ),
  series(
    'systems',
    '分布式训练',
    'Distributed training',
    'tensor2tensor horovod gpipe megatron zero deepspeed zero-infinity mt-nlg palm ulysses meta-infra cloudmatrix',
  ),
  series(
    'precision',
    '低精度与压缩',
    'Precision & compression',
    'mixed-precision tinybert distilbert albert llm-int8 fp8-formats gptq qlora awq minillm bitnet-158 r1-distill',
  ),
  series(
    'serving',
    '推理与缓存',
    'Inference & caching',
    'onnx tpu-edge mqa inf1 flashattention speculative gqa pagedattention sglang medusa deepseek-v2 mooncake deepseek-disk-cache prompt-cache engram-memory gpt-6-cache',
  ),
  category('gpu', 'GPU 换代', 'GPU generations'),
  category('tpu', 'TPU 换代', 'TPU generations'),
  category('npu', 'NPU 与端侧', 'NPUs & edge devices'),
  category('trn', 'Trainium 换代', 'Trainium generations'),
  category('storage', '存储与数据中心', 'Storage & facilities'),
  category('data', '训练与评测语料', 'Training & test data'),
  series(
    'foundation',
    '基础模型与规模',
    'Pretraining & scale',
    'transformer ulmfit elmo gpt bert gpt-2 xlnet roberta t5 scaling-laws swiglu gpt-3 gopher chinchilla palm llama llama-2 llama-3 llama3-report',
  ),
  series(
    'experts',
    '混合专家与记忆',
    'Experts & memory',
    'gshard switch mixtral deepseekmoe deepseek-v2 deepseek-v3 llama-4 kimi-k2 engram-memory',
  ),
  series(
    'alignment',
    '指令与偏好对齐',
    'Tuning & alignment',
    'ppo human-feedback prompt-tuning lora flan hhh instructgpt self-instruct chatgpt constitutional-ai dpo llama-guard orpo',
  ),
  series(
    'reason',
    '推理与验证',
    'Reasoning & verification',
    'gsm8k cot-paper process-verifier deepseekmath test-compute o1 kimi-k15 deepseek-r1 r1-distill s1-scaling dapo o3-o4 qwen3 kimi-k2-thinking',
  ),
  series('retrieval', '检索增强', 'Retrieval', 'sbert realm dpr rag retriever-distill retro graphrag'),
  series(
    'multimodal',
    '多模态交互',
    'Multimodality',
    'multimodel vit clip dalle-text-image whisper blip2 llava gemini sora gpt-4o qwen2-vl gemini-robotics gpt-live-12',
  ),
  series(
    'tools',
    '代码与工具调用',
    'Code & tool use',
    'copilot codex react-agents toolformer toolllm code-llama swe-bench claude-computer qwen25-coder mcp codex-cloud gpt-53-codex deepseek-v41-1214',
  ),
  series(
    'open',
    '开放权重与授权',
    'Open releases & rights',
    'gpt2-full opt bloom glm-130b llama chatglm llama-2 qwen mistral-7b gemma llama-3 llama-31 olmo2 deepseek-r1 common-pile gpt-oss',
  ),
  category('ethics', '伦理、隐私与评测', 'Ethics, privacy & testing'),
  category('court', '诉讼与裁定', 'Legal disputes'),
]

export function timelinesAt(cutoff: number) {
  return timelines
    .map(t => ({ ...t, records: t.records.filter(e => e.turn <= cutoff) }))
    .filter(t => t.records.length)
}

export function timelineOf(id: string, options = timelines) {
  const matches = options.filter(t => t.records.some(e => e.id === id))
  // Start in the component family when a chip or facility also appears on a research timeline.
  const item = matches[0]?.records.find(e => e.id === id)
  return (item && matches.find(t => t.id === trackOf(item))) ?? matches[0]
}
