"use strict";
const toolboxSpecs = [
  {
    "id": "inference-cost",
    "name": "LLM Inference Cost Calculator",
    "short": "Inference cost",
    "icon": "01",
    "description": "Estimate per-request and monthly LLM API costs for input, cached input and generated tokens.",
    "intro": "Plan API usage using your own provider rates. All prices are illustrative inputs, not current vendor pricing.",
    "fields": [
      {
        "key": "requests",
        "label": "Requests per month",
        "value": 10000,
        "min": 0,
        "max": 1000000000,
        "unit": "requests",
        "help": "Total billable requests, including retries if applicable.",
        "integer": true
      },
      {
        "key": "input",
        "label": "Input tokens per request",
        "value": 2000,
        "min": 0,
        "max": 100000000,
        "unit": "tokens",
        "help": "Total prompt tokens, including cached tokens.",
        "integer": true
      },
      {
        "key": "cached",
        "label": "Cached input tokens per request",
        "value": 500,
        "min": 0,
        "max": 100000000,
        "unit": "tokens",
        "help": "A subset of input tokens, not additional tokens.",
        "integer": true
      },
      {
        "key": "out",
        "label": "Output tokens per request",
        "value": 500,
        "min": 0,
        "max": 100000000,
        "unit": "tokens",
        "help": "Average generated tokens, including billed reasoning tokens where applicable.",
        "integer": true
      },
      {
        "key": "inputRate",
        "label": "Uncached input rate",
        "value": 2,
        "min": 0,
        "max": 1000000,
        "unit": "USD / M tokens",
        "help": "Enter your provider's rate.",
        "integer": false
      },
      {
        "key": "cacheRate",
        "label": "Cached input rate",
        "value": 0.5,
        "min": 0,
        "max": 1000000,
        "unit": "USD / M tokens",
        "help": "Enter the rate for cached reads; excludes cache writes.",
        "integer": false
      },
      {
        "key": "outputRate",
        "label": "Output rate",
        "value": 8,
        "min": 0,
        "max": 1000000,
        "unit": "USD / M tokens",
        "help": "Enter your provider's rate.",
        "integer": false
      }
    ],
    "outputs": [
      {
        "key": "monthly",
        "label": "Monthly API cost",
        "unit": "USD",
        "digits": 2
      },
      {
        "key": "perRequest",
        "label": "Cost per request",
        "unit": "USD",
        "digits": 6
      },
      {
        "key": "uncachedCost",
        "label": "Uncached input cost",
        "unit": "USD",
        "digits": 2
      },
      {
        "key": "cachedCost",
        "label": "Cached input cost",
        "unit": "USD",
        "digits": 2
      },
      {
        "key": "outputCost",
        "label": "Output cost",
        "unit": "USD",
        "digits": 2
      },
      {
        "key": "totalTokens",
        "label": "Monthly billed tokens",
        "unit": "tokens",
        "digits": 0
      }
    ],
    "formula": "Per request = ((input − cached) × input rate + cached × cached rate + output × output rate) / 1,000,000. Monthly cost = cost per request × requests.",
    "limits": "Excludes taxes, tool fees, cache write charges, minimum commitments, tiered rates and provider-specific billing rules. Enter effective averages or calculate separate scenarios."
  },
  {
    "id": "token-context",
    "name": "Token and Context Budget Estimator",
    "short": "Token & context",
    "icon": "02",
    "description": "Estimate text tokens and allocate a model context window across prompts, history, output and safety margin.",
    "intro": "Use a character-count heuristic for planning, or paste text locally. It is not a model-specific tokenizer.",
    "text": true,
    "fields": [
      {
        "key": "characters",
        "label": "Text characters (manual)",
        "value": 12000,
        "min": 0,
        "max": 100000000,
        "unit": "characters",
        "help": "Used when no text is pasted. Counts Unicode code points.",
        "integer": true
      },
      {
        "key": "charsPerToken",
        "label": "Average characters per token",
        "value": 4,
        "min": 0.25,
        "max": 100,
        "unit": "chars / token",
        "help": "Varies widely with language, code and tokenizer.",
        "integer": false
      },
      {
        "key": "otherTokens",
        "label": "Other input tokens",
        "value": 2000,
        "min": 0,
        "max": 100000000,
        "unit": "tokens",
        "help": "System instructions, history, tools, retrieved context and other known tokens.",
        "integer": true
      },
      {
        "key": "context",
        "label": "Combined context window",
        "value": 32768,
        "min": 1,
        "max": 1000000000,
        "unit": "tokens",
        "help": "Use the model's actual combined context limit.",
        "integer": true
      },
      {
        "key": "outputReserve",
        "label": "Reserved output tokens",
        "value": 4096,
        "min": 0,
        "max": 100000000,
        "unit": "tokens",
        "help": "Also respect the model's separate output cap.",
        "integer": true
      },
      {
        "key": "margin",
        "label": "Safety margin",
        "value": 10,
        "min": 0,
        "max": 100,
        "unit": "% of context",
        "help": "Reserved buffer for estimation and framing overhead.",
        "integer": false
      }
    ],
    "outputs": [
      {
        "key": "remaining",
        "label": "Remaining context",
        "unit": "tokens",
        "digits": 0
      },
      {
        "key": "textTokens",
        "label": "Estimated text tokens",
        "unit": "tokens",
        "digits": 0
      },
      {
        "key": "inputTokens",
        "label": "Estimated input tokens",
        "unit": "tokens",
        "digits": 0
      },
      {
        "key": "reserved",
        "label": "Total allocated context",
        "unit": "tokens",
        "digits": 0
      },
      {
        "key": "utilization",
        "label": "Context allocation",
        "unit": "%",
        "digits": 1
      },
      {
        "key": "status",
        "label": "Budget status",
        "unit": "",
        "digits": 2
      }
    ],
    "formula": "Text tokens ≈ ceil(characters / characters per token). Allocated context = text tokens + other input tokens + output reserve + ceil(context × margin / 100). Remaining = context − allocated.",
    "limits": "Character estimates are not exact tokenization. Multimodal inputs, tool schemas, chat templates, special tokens and model-specific generation limits may change the result. Pasted text stays in memory and is not sent or saved."
  },
  {
    "id": "rag-storage",
    "name": "RAG Storage Calculator",
    "short": "RAG storage",
    "icon": "03",
    "description": "Estimate vector database storage from corpus tokens, chunk overlap, embedding dimensions, precision and replication.",
    "intro": "Model a single continuous corpus for a first-order storage estimate, then adjust overhead for the chosen database and index.",
    "fields": [
      {
        "key": "corpus",
        "label": "Corpus tokens",
        "value": 10000000,
        "min": 0,
        "max": 1000000000000,
        "unit": "tokens",
        "help": "Total source tokens before chunking.",
        "integer": true
      },
      {
        "key": "chunk",
        "label": "Chunk size",
        "value": 512,
        "min": 1,
        "max": 10000000,
        "unit": "tokens",
        "help": "Maximum tokens per chunk.",
        "integer": true
      },
      {
        "key": "overlap",
        "label": "Chunk overlap",
        "value": 64,
        "min": 0,
        "max": 10000000,
        "unit": "tokens",
        "help": "Must be smaller than chunk size.",
        "integer": true
      },
      {
        "key": "dimensions",
        "label": "Embedding dimensions",
        "value": 1536,
        "min": 1,
        "max": 65536,
        "unit": "dimensions",
        "help": "Use the actual embedding model's output width.",
        "integer": true
      },
      {
        "key": "bytes",
        "label": "Bytes per vector element",
        "value": 4,
        "min": 0.125,
        "max": 8,
        "unit": "bytes",
        "help": "4 = FP32; 2 = FP16; 1 = int8. Packed formats are approximate.",
        "integer": false
      },
      {
        "key": "metadata",
        "label": "Metadata and stored text per chunk",
        "value": 1024,
        "min": 0,
        "max": 1000000000,
        "unit": "bytes",
        "help": "Average metadata plus any chunk text stored with each vector.",
        "integer": true
      },
      {
        "key": "overhead",
        "label": "Additional index and storage overhead",
        "value": 30,
        "min": 0,
        "max": 1000,
        "unit": "%",
        "help": "Percentage of vectors plus metadata; benchmark your database.",
        "integer": false
      },
      {
        "key": "copies",
        "label": "Total stored copies",
        "value": 2,
        "min": 1,
        "max": 100,
        "unit": "copies",
        "help": "Includes the primary and replicas.",
        "integer": true
      }
    ],
    "outputs": [
      {
        "key": "total",
        "label": "Total replicated storage",
        "unit": "GB",
        "digits": 3
      },
      {
        "key": "chunks",
        "label": "Estimated chunks",
        "unit": "chunks",
        "digits": 0
      },
      {
        "key": "vectors",
        "label": "Raw vector storage",
        "unit": "GB",
        "digits": 3
      },
      {
        "key": "payload",
        "label": "Metadata and text",
        "unit": "GB",
        "digits": 3
      },
      {
        "key": "oneCopy",
        "label": "Storage per copy",
        "unit": "GB",
        "digits": 3
      }
    ],
    "formula": "For N > 0, chunks = 1 + ceil(max(0, N − chunk size) / (chunk size − overlap)); empty corpus = 0. Raw vector bytes = chunks × dimensions × bytes per element. Total = (vector bytes + metadata bytes) × (1 + overhead / 100) × copies. 1 GB = 10⁹ bytes.",
    "limits": "Real per-document chunk boundaries, deduplication, sparse vectors, HNSW settings, write-ahead logs, backups and compression can materially change storage. This is not a billing quote."
  },
  {
    "id": "gpu-memory",
    "name": "GPU Memory Estimator",
    "short": "GPU memory",
    "icon": "04",
    "description": "Estimate LLM inference memory with model weights, architecture-aware KV cache, concurrent sequences and runtime reserve.",
    "intro": "Estimate a dense autoregressive transformer with a standard key/value cache. Enter the model's actual architecture and usable device memory.",
    "fields": [
      {
        "key": "parameters",
        "label": "Total model parameters",
        "value": 8,
        "min": 0.001,
        "max": 10000,
        "unit": "billion",
        "help": "Total resident parameters, including all resident experts for MoE.",
        "integer": false
      },
      {
        "key": "bits",
        "label": "Weight precision",
        "value": 4,
        "min": 1,
        "max": 32,
        "unit": "bits / parameter",
        "help": "Nominal effective precision before additional overhead.",
        "integer": false
      },
      {
        "key": "weightOverhead",
        "label": "Weight packing overhead",
        "value": 10,
        "min": 0,
        "max": 1000,
        "unit": "%",
        "help": "Accounts for scales, metadata and unquantized tensors as an estimate.",
        "integer": false
      },
      {
        "key": "layers",
        "label": "Attention layers",
        "value": 32,
        "min": 1,
        "max": 2048,
        "unit": "layers",
        "help": "Layers that maintain a KV cache.",
        "integer": true
      },
      {
        "key": "kvHeads",
        "label": "KV heads per layer",
        "value": 8,
        "min": 1,
        "max": 1024,
        "unit": "heads",
        "help": "Use KV heads, not query heads, for grouped-query attention.",
        "integer": true
      },
      {
        "key": "headDim",
        "label": "Attention head dimension",
        "value": 128,
        "min": 1,
        "max": 8192,
        "unit": "dimensions",
        "help": "Key/value head width.",
        "integer": true
      },
      {
        "key": "context",
        "label": "Cached sequence length",
        "value": 8192,
        "min": 1,
        "max": 10000000,
        "unit": "tokens",
        "help": "Maximum cached prompt plus generated tokens per sequence.",
        "integer": true
      },
      {
        "key": "sequences",
        "label": "Concurrent sequences",
        "value": 1,
        "min": 1,
        "max": 10000,
        "unit": "sequences",
        "help": "Independent sequences at the configured cache length.",
        "integer": true
      },
      {
        "key": "kvBits",
        "label": "KV cache precision",
        "value": 16,
        "min": 1,
        "max": 32,
        "unit": "bits / element",
        "help": "Use the runtime's actual cache precision.",
        "integer": false
      },
      {
        "key": "reserve",
        "label": "Runtime and activation reserve",
        "value": 2,
        "min": 0,
        "max": 100000,
        "unit": "GiB",
        "help": "Working buffers, activations and runtime overhead.",
        "integer": false
      },
      {
        "key": "available",
        "label": "Usable device memory",
        "value": 16,
        "min": 0,
        "max": 100000,
        "unit": "GiB",
        "help": "Available memory for inference, not necessarily advertised VRAM.",
        "integer": false
      }
    ],
    "outputs": [
      {
        "key": "total",
        "label": "Total inference memory",
        "unit": "GiB",
        "digits": 2
      },
      {
        "key": "weights",
        "label": "Estimated resident weights",
        "unit": "GiB",
        "digits": 2
      },
      {
        "key": "kv",
        "label": "Estimated KV cache",
        "unit": "GiB",
        "digits": 2
      },
      {
        "key": "remaining",
        "label": "Remaining device memory",
        "unit": "GiB",
        "digits": 2
      },
      {
        "key": "status",
        "label": "Estimated fit",
        "unit": "",
        "digits": 2
      }
    ],
    "formula": "Weight bytes ≈ parameters × 10⁹ × bits / 8 × (1 + weight overhead / 100). KV bytes = 2 × layers × KV heads × head dimension × context × sequences × KV bits / 8. Total GiB = (weight bytes + KV bytes) / 2³⁰ + runtime reserve.",
    "limits": "Does not model tensor parallelism, offloading, sliding-window or hybrid attention, MLA, paged-cache fragmentation or peak prefill memory. A fit estimate is not proof of runtime compatibility."
  },
  {
    "id": "quantization",
    "name": "LLM Quantization Calculator",
    "short": "Quantization",
    "icon": "05",
    "description": "Compare theoretical model weight sizes across bit depths and estimate storage savings versus a baseline.",
    "intro": "Compare effective weight sizes without confusing file size with full inference memory.",
    "fields": [
      {
        "key": "parameters",
        "label": "Model parameters",
        "value": 8,
        "min": 0.001,
        "max": 10000,
        "unit": "billion",
        "help": "Total parameters included in the weight file.",
        "integer": false
      },
      {
        "key": "baseline",
        "label": "Baseline precision",
        "value": 16,
        "min": 1,
        "max": 32,
        "unit": "bits / parameter",
        "help": "FP16 or BF16 is nominally 16 bits.",
        "integer": false
      },
      {
        "key": "target",
        "label": "Target precision",
        "value": 4,
        "min": 1,
        "max": 32,
        "unit": "bits / parameter",
        "help": "Nominal bit depth, or an effective average for mixed precision.",
        "integer": false
      },
      {
        "key": "baselineOverhead",
        "label": "Baseline overhead",
        "value": 0,
        "min": 0,
        "max": 1000,
        "unit": "%",
        "help": "Additional metadata or format overhead.",
        "integer": false
      },
      {
        "key": "targetOverhead",
        "label": "Target overhead",
        "value": 10,
        "min": 0,
        "max": 1000,
        "unit": "%",
        "help": "Quantization scales, metadata and other format overhead.",
        "integer": false
      }
    ],
    "outputs": [
      {
        "key": "targetSize",
        "label": "Target weight size",
        "unit": "GiB",
        "digits": 3
      },
      {
        "key": "baselineSize",
        "label": "Baseline weight size",
        "unit": "GiB",
        "digits": 3
      },
      {
        "key": "saved",
        "label": "Weight space saved",
        "unit": "GiB",
        "digits": 3
      },
      {
        "key": "reduction",
        "label": "Weight size reduction",
        "unit": "%",
        "digits": 2
      },
      {
        "key": "ratio",
        "label": "Baseline / target ratio",
        "unit": "×",
        "digits": 2
      },
      {
        "key": "raw4",
        "label": "Theoretical 4-bit weights",
        "unit": "GiB",
        "digits": 3
      },
      {
        "key": "raw8",
        "label": "Theoretical 8-bit weights",
        "unit": "GiB",
        "digits": 3
      },
      {
        "key": "raw16",
        "label": "Theoretical 16-bit weights",
        "unit": "GiB",
        "digits": 3
      }
    ],
    "formula": "Weight size (GiB) = parameters × 10⁹ × bits / 8 × (1 + overhead / 100) / 2³⁰. Savings = baseline − target; reduction = savings / baseline × 100.",
    "limits": "Theoretical weights only. Actual formats can store tensors at mixed precision and add metadata, alignment and quantization scales. Quantization quality, throughput and memory fit require separate measurement."
  },
  {
    "id": "cloud-local-cost",
    "name": "Cloud vs Local Inference Cost Calculator",
    "short": "Cloud vs local",
    "icon": "06",
    "description": "Compare cloud API spending against local hardware amortization, active electricity, operating costs and throughput capacity.",
    "intro": "Compare like-for-like workload costs with a blended API rate and measured effective local throughput.",
    "fields": [
      {
        "key": "demand",
        "label": "Monthly workload",
        "value": 100,
        "min": 0,
        "max": 1000000000,
        "unit": "million tokens",
        "help": "Use the same input/output token accounting for cloud and local.",
        "integer": false
      },
      {
        "key": "cloudRate",
        "label": "Blended cloud API rate",
        "value": 3,
        "min": 0,
        "max": 1000000,
        "unit": "USD / M tokens",
        "help": "Weighted average of relevant input, output and cached rates.",
        "integer": false
      },
      {
        "key": "hardware",
        "label": "Incremental hardware cost",
        "value": 2000,
        "min": 0,
        "max": 1000000000,
        "unit": "USD",
        "help": "Upfront equipment cost attributable to this workload.",
        "integer": false
      },
      {
        "key": "months",
        "label": "Amortization period",
        "value": 36,
        "min": 1,
        "max": 1200,
        "unit": "months",
        "help": "Straight-line allocation; does not assume resale value.",
        "integer": true
      },
      {
        "key": "throughput",
        "label": "Effective local throughput",
        "value": 80,
        "min": 0.001,
        "max": 1000000000,
        "unit": "tokens / second",
        "help": "Measured aggregate throughput for the same workload, including prefill and generation.",
        "integer": false
      },
      {
        "key": "watts",
        "label": "Average active power",
        "value": 250,
        "min": 0,
        "max": 10000000,
        "unit": "watts",
        "help": "Whole-system power under load.",
        "integer": false
      },
      {
        "key": "electricity",
        "label": "Electricity price",
        "value": 0.3,
        "min": 0,
        "max": 10000,
        "unit": "USD / kWh",
        "help": "Enter the local marginal energy rate.",
        "integer": false
      },
      {
        "key": "other",
        "label": "Other monthly local costs",
        "value": 10,
        "min": 0,
        "max": 1000000000,
        "unit": "USD",
        "help": "Include idle power, cooling, maintenance, hosting and administration if relevant.",
        "integer": false
      },
      {
        "key": "hours",
        "label": "Available inference time per month",
        "value": 720,
        "min": 0,
        "max": 744,
        "unit": "hours",
        "help": "Available active compute time after other workloads and downtime.",
        "integer": false
      }
    ],
    "outputs": [
      {
        "key": "difference",
        "label": "Cloud minus local cost",
        "unit": "USD",
        "digits": 2
      },
      {
        "key": "cloud",
        "label": "Cloud monthly cost",
        "unit": "USD",
        "digits": 2
      },
      {
        "key": "local",
        "label": "Projected local monthly cost",
        "unit": "USD",
        "digits": 2
      },
      {
        "key": "energy",
        "label": "Active electricity cost",
        "unit": "USD",
        "digits": 2
      },
      {
        "key": "requiredHours",
        "label": "Required inference time",
        "unit": "hours",
        "digits": 2
      },
      {
        "key": "capacity",
        "label": "Monthly local capacity",
        "unit": "M tokens",
        "digits": 3
      },
      {
        "key": "breakEven",
        "label": "Break-even workload",
        "unit": "M tokens",
        "digits": 3
      },
      {
        "key": "breakEvenStatus",
        "label": "Break-even feasibility",
        "unit": "",
        "digits": 2
      },
      {
        "key": "status",
        "label": "Capacity and cost assessment",
        "unit": "",
        "digits": 2
      }
    ],
    "formula": "Required hours = demand × 10⁶ / (throughput × 3600). Local cost = hardware / months + other monthly costs + required hours × watts / 1000 × electricity. Break-even demand = monthly fixed cost / (cloud rate − local energy cost per million tokens), when the denominator is positive. Capacity = throughput × available hours × 3600 / 10⁶.",
    "limits": "Local cost is a projection even if demand exceeds capacity; in that case it is not an achievable deployment plan. Break-even above monthly local capacity is not attainable without more capacity. When fixed cost is zero and the rates are equal, every feasible workload has equal cost. Excludes financing, taxes, redundancy, idle energy unless included above, and differences in quality or service levels."
  },
  {
    "id": "deployment-planner",
    "name": "AI Deployment Planner",
    "short": "Deployment planner",
    "icon": "07",
    "description": "Assess AI deployment feasibility across context, GPU memory, RAG storage, workload capacity and cloud versus local inference costs.",
    "intro": "One consistent workload model, five independent feasibility gates. Compare an entire deployment scenario before investing in infrastructure.",
    "fields": [
      {
        "key": "requests",
        "label": "Requests per month",
        "value": 10000,
        "min": 0,
        "max": 1000000000,
        "unit": "requests",
        "help": "Total billable requests, including retries if applicable.",
        "integer": true
      },
      {
        "key": "input",
        "label": "Average total input tokens / request",
        "value": 2000,
        "min": 0,
        "max": 100000000,
        "unit": "tokens",
        "help": "Include system, history, tools and retrieved chunks. Average drives API cost; use a separate peak below.",
        "integer": true
      },
      {
        "key": "cached",
        "label": "Cached input tokens per request",
        "value": 500,
        "min": 0,
        "max": 100000000,
        "unit": "tokens",
        "help": "A subset of input tokens, not additional tokens.",
        "integer": true
      },
      {
        "key": "out",
        "label": "Average generated tokens / request",
        "value": 500,
        "min": 0,
        "max": 100000000,
        "unit": "tokens",
        "help": "Average generated tokens, including billed reasoning tokens where applicable.",
        "integer": true
      },
      {
        "key": "peakInput",
        "label": "Peak input tokens / request",
        "value": 6000,
        "min": 0,
        "max": 100000000,
        "unit": "tokens",
        "help": "Maximum planned input, not average. Must cover average input.",
        "integer": true
      },
      {
        "key": "outputReserve",
        "label": "Maximum planned generated tokens",
        "value": 2048,
        "min": 0,
        "max": 100000000,
        "unit": "tokens",
        "help": "Must cover average generated tokens and fit the model's separate output limit.",
        "integer": true
      },
      {
        "key": "context",
        "label": "Configured context / KV allocation",
        "value": 8192,
        "min": 1,
        "max": 10000000,
        "unit": "tokens",
        "help": "Conservative memory estimate assumes every concurrent sequence fills this length.",
        "integer": true
      },
      {
        "key": "margin",
        "label": "Safety margin",
        "value": 10,
        "min": 0,
        "max": 100,
        "unit": "% of context",
        "help": "Reserved buffer for estimation and framing overhead.",
        "integer": false
      },
      {
        "key": "sequences",
        "label": "Peak concurrent sequences",
        "value": 2,
        "min": 1,
        "max": 10000,
        "unit": "sequences",
        "help": "Independent sequences at the configured cache length.",
        "integer": true
      },
      {
        "key": "parameters",
        "label": "Total model parameters",
        "value": 8,
        "min": 0.001,
        "max": 10000,
        "unit": "billion",
        "help": "Total resident parameters, including all resident experts for MoE.",
        "integer": false
      },
      {
        "key": "bits",
        "label": "Weight precision",
        "value": 4,
        "min": 1,
        "max": 32,
        "unit": "bits / parameter",
        "help": "Nominal effective precision before additional overhead.",
        "integer": false
      },
      {
        "key": "weightOverhead",
        "label": "Weight packing overhead",
        "value": 10,
        "min": 0,
        "max": 1000,
        "unit": "%",
        "help": "Accounts for scales, metadata and unquantized tensors as an estimate.",
        "integer": false
      },
      {
        "key": "layers",
        "label": "Attention layers",
        "value": 32,
        "min": 1,
        "max": 2048,
        "unit": "layers",
        "help": "Layers that maintain a KV cache.",
        "integer": true
      },
      {
        "key": "kvHeads",
        "label": "KV heads per layer",
        "value": 8,
        "min": 1,
        "max": 1024,
        "unit": "heads",
        "help": "Use KV heads, not query heads, for grouped-query attention.",
        "integer": true
      },
      {
        "key": "headDim",
        "label": "Attention head dimension",
        "value": 128,
        "min": 1,
        "max": 8192,
        "unit": "dimensions",
        "help": "Key/value head width.",
        "integer": true
      },
      {
        "key": "kvBits",
        "label": "KV cache precision",
        "value": 16,
        "min": 1,
        "max": 32,
        "unit": "bits / element",
        "help": "Use the runtime's actual cache precision.",
        "integer": false
      },
      {
        "key": "reserve",
        "label": "Runtime and activation reserve",
        "value": 2,
        "min": 0,
        "max": 100000,
        "unit": "GiB",
        "help": "Working buffers, activations and runtime overhead.",
        "integer": false
      },
      {
        "key": "available",
        "label": "Usable device memory",
        "value": 16,
        "min": 0,
        "max": 100000,
        "unit": "GiB",
        "help": "Available memory for inference, not necessarily advertised VRAM.",
        "integer": false
      },
      {
        "key": "testedConcurrency",
        "label": "Validated concurrent sequences",
        "value": 0,
        "min": 0,
        "max": 10000,
        "unit": "sequences",
        "help": "Maximum concurrency measured for this exact model, workload, context, precision, hardware and throughput under your latency targets. Enter 0 if untested. Changing these assumptions clears this value.",
        "integer": true
      },
      {
        "key": "corpus",
        "label": "Corpus tokens",
        "value": 10000000,
        "min": 0,
        "max": 1000000000000,
        "unit": "tokens",
        "help": "Total source tokens before chunking.",
        "integer": true
      },
      {
        "key": "chunk",
        "label": "Chunk size",
        "value": 512,
        "min": 1,
        "max": 10000000,
        "unit": "tokens",
        "help": "Maximum tokens per chunk.",
        "integer": true
      },
      {
        "key": "overlap",
        "label": "Chunk overlap",
        "value": 64,
        "min": 0,
        "max": 10000000,
        "unit": "tokens",
        "help": "Must be smaller than chunk size.",
        "integer": true
      },
      {
        "key": "dimensions",
        "label": "Embedding dimensions",
        "value": 1536,
        "min": 1,
        "max": 65536,
        "unit": "dimensions",
        "help": "Use the actual embedding model's output width.",
        "integer": true
      },
      {
        "key": "bytes",
        "label": "Bytes per vector element",
        "value": 4,
        "min": 0.125,
        "max": 8,
        "unit": "bytes",
        "help": "4 = FP32; 2 = FP16; 1 = int8. Packed formats are approximate.",
        "integer": false
      },
      {
        "key": "metadata",
        "label": "Metadata and stored text per chunk",
        "value": 1024,
        "min": 0,
        "max": 1000000000,
        "unit": "bytes",
        "help": "Average metadata plus any chunk text stored with each vector.",
        "integer": true
      },
      {
        "key": "overhead",
        "label": "Additional index and storage overhead",
        "value": 30,
        "min": 0,
        "max": 1000,
        "unit": "%",
        "help": "Percentage of vectors plus metadata; benchmark your database.",
        "integer": false
      },
      {
        "key": "copies",
        "label": "Total stored copies",
        "value": 2,
        "min": 1,
        "max": 100,
        "unit": "copies",
        "help": "Includes the primary and replicas.",
        "integer": true
      },
      {
        "key": "storageBudget",
        "label": "Usable total retrieval storage",
        "value": 20,
        "min": 0,
        "max": 1000000000000,
        "unit": "GB",
        "help": "Budget across all stored copies; use decimal GB and allow separate room for backups and logs.",
        "integer": false
      },
      {
        "key": "inputRate",
        "label": "Uncached input rate",
        "value": 2,
        "min": 0,
        "max": 1000000,
        "unit": "USD / M tokens",
        "help": "Enter your provider's rate.",
        "integer": false
      },
      {
        "key": "cacheRate",
        "label": "Cached input rate",
        "value": 0.5,
        "min": 0,
        "max": 1000000,
        "unit": "USD / M tokens",
        "help": "Enter the rate for cached reads; excludes cache writes.",
        "integer": false
      },
      {
        "key": "outputRate",
        "label": "Output rate",
        "value": 8,
        "min": 0,
        "max": 1000000,
        "unit": "USD / M tokens",
        "help": "Enter your provider's rate.",
        "integer": false
      },
      {
        "key": "hardware",
        "label": "Incremental hardware cost",
        "value": 2000,
        "min": 0,
        "max": 1000000000,
        "unit": "USD",
        "help": "Upfront equipment cost attributable to this workload.",
        "integer": false
      },
      {
        "key": "months",
        "label": "Amortization period",
        "value": 36,
        "min": 1,
        "max": 1200,
        "unit": "months",
        "help": "Straight-line allocation; does not assume resale value.",
        "integer": true
      },
      {
        "key": "throughput",
        "label": "Effective local throughput",
        "value": 80,
        "min": 0.001,
        "max": 1000000000,
        "unit": "tokens / second",
        "help": "Measured aggregate throughput for the same workload, including prefill and generation.",
        "integer": false
      },
      {
        "key": "watts",
        "label": "Average active power",
        "value": 250,
        "min": 0,
        "max": 10000000,
        "unit": "watts",
        "help": "Whole-system power under load.",
        "integer": false
      },
      {
        "key": "electricity",
        "label": "Electricity price",
        "value": 0.3,
        "min": 0,
        "max": 10000,
        "unit": "USD / kWh",
        "help": "Enter the local marginal energy rate.",
        "integer": false
      },
      {
        "key": "other",
        "label": "Other monthly local costs",
        "value": 10,
        "min": 0,
        "max": 1000000000,
        "unit": "USD",
        "help": "Include idle power, cooling, maintenance, hosting and administration if relevant.",
        "integer": false
      },
      {
        "key": "hours",
        "label": "Available inference time per month",
        "value": 720,
        "min": 0,
        "max": 744,
        "unit": "hours",
        "help": "Available active compute time after other workloads and downtime.",
        "integer": false
      }
    ],
    "outputs": [
      {
        "key": "local",
        "label": "Projected local monthly cost",
        "unit": "USD",
        "digits": 2
      },
      {
        "key": "cloud",
        "label": "Cloud monthly API cost",
        "unit": "USD",
        "digits": 2
      },
      {
        "key": "difference",
        "label": "Cloud minus local cost",
        "unit": "USD",
        "digits": 2
      },
      {
        "key": "verdict",
        "label": "Planning assessment",
        "unit": "",
        "digits": 2
      },
      {
        "key": "contextStatus",
        "label": "Context gate",
        "unit": "",
        "digits": 2
      },
      {
        "key": "contextRemaining",
        "label": "Peak context headroom",
        "unit": "tokens",
        "digits": 0
      },
      {
        "key": "memoryStatus",
        "label": "Memory gate",
        "unit": "",
        "digits": 2
      },
      {
        "key": "memory",
        "label": "Estimated inference memory",
        "unit": "GiB",
        "digits": 2
      },
      {
        "key": "memoryRemaining",
        "label": "Usable memory headroom",
        "unit": "GiB",
        "digits": 2
      },
      {
        "key": "storageStatus",
        "label": "Retrieval storage gate",
        "unit": "",
        "digits": 2
      },
      {
        "key": "storage",
        "label": "Replicated retrieval storage",
        "unit": "GB",
        "digits": 3
      },
      {
        "key": "storageRemaining",
        "label": "Storage headroom",
        "unit": "GB",
        "digits": 3
      },
      {
        "key": "capacityStatus",
        "label": "Monthly capacity gate",
        "unit": "",
        "digits": 2
      },
      {
        "key": "hoursRequired",
        "label": "Required local inference time",
        "unit": "hours",
        "digits": 2
      },
      {
        "key": "capacityRemaining",
        "label": "Available time headroom",
        "unit": "hours",
        "digits": 2
      },
      {
        "key": "concurrencyStatus",
        "label": "Concurrency gate",
        "unit": "",
        "digits": 2
      },
      {
        "key": "tokens",
        "label": "Monthly billed tokens",
        "unit": "tokens",
        "digits": 0
      },
      {
        "key": "chunks",
        "label": "Estimated vector chunks",
        "unit": "chunks",
        "digits": 0
      },
      {
        "key": "energy",
        "label": "Active electricity cost",
        "unit": "USD",
        "digits": 2
      }
    ],
    "formula": "Peak context uses peak input + output reserve + ceil(context × margin / 100). Memory uses the configured context and peak concurrent sequences, including weights, standard KV cache and runtime reserve. Retrieval storage uses chunk overlap, vector width, metadata, index overhead and copies. Cloud costs use average billable tokens and separate cached rates. Local hours use the same billed token volume divided by measured effective aggregate throughput; local cost adds energy, amortization and other costs. Concurrency is a declared measurement gate, not a queueing simulation.",
    "limits": "A passing estimate is not a production-readiness guarantee. Standard KV cache only; no tensor parallelism, paging, offload, latency/SLO, burst arrival model, provider fees or separate embedding-inference cost. Throughput must be measured for the same workload, model, precision and peak concurrency. The local cost is hypothetical whenever a local feasibility gate fails. Retrieval storage excludes backups/logs unless budgeted. Cloud rate inputs are illustrative, not live prices. A zero-request workload still incurs configured fixed local costs."
  }
];
function createMath(specs){
 "use strict";
 const GiB=2**30, million=1e6, billion=1e9;
 const finite=(x)=>typeof x==="number"&&Number.isFinite(x);
 const definitions=Object.freeze(Object.fromEntries(specs.map(s=>[s.id,s])));
 function calculate(id,values){
  if(!Object.hasOwn(definitions,id)) throw new Error("Unknown calculator.");
  if(!values||typeof values!=="object")throw new Error("Missing calculator inputs.");
  const x=Object.create(null);
  for(const f of definitions[id].fields){
   const v=values[f.key];
   if(!Object.hasOwn(values,f.key)||!finite(v)||v<f.min||v>f.max||(f.integer&&!Number.isInteger(v)))throw new Error(f.label+" must be "+(f.integer?"a whole number":"a number")+" between "+f.min+" and "+f.max+".");
   x[f.key]=v;
  }
  let result;
  switch(id){
   case "inference-cost":{
    if(x.cached>x.input)throw new Error("Cached input cannot exceed total input tokens.");
    const totalTokens=(x.input+x.out)*x.requests;
    if(!Number.isSafeInteger(totalTokens))throw new Error("Monthly token count exceeds the exact integer range; split the workload into smaller scenarios.");
    const uncached=(x.input-x.cached)*x.inputRate/million, cached=x.cached*x.cacheRate/million, generated=x.out*x.outputRate/million, perRequest=uncached+cached+generated;
    result={perRequest,monthly:perRequest*x.requests,uncachedCost:uncached*x.requests,cachedCost:cached*x.requests,outputCost:generated*x.requests,totalTokens};break;
   }
   case "token-context":{
    const textTokens=Math.ceil(x.characters/x.charsPerToken),inputTokens=textTokens+x.otherTokens,reserved=inputTokens+x.outputReserve+Math.ceil(x.context*x.margin/100),remaining=x.context-reserved;
    result={textTokens,inputTokens,reserved,remaining,utilization:reserved/x.context*100,status:remaining<0?"Over budget":remaining===0?"Fully allocated":"Within estimated budget"};break;
   }
   case "rag-storage":{
    if(x.overlap>=x.chunk)throw new Error("Chunk overlap must be smaller than chunk size.");
    const chunks=x.corpus===0?0:1+Math.ceil(Math.max(0,x.corpus-x.chunk)/(x.chunk-x.overlap));
    const vectors=chunks*x.dimensions*x.bytes/billion,payload=chunks*x.metadata/billion,oneCopy=(vectors+payload)*(1+x.overhead/100);
    result={chunks,vectors,payload,oneCopy,total:oneCopy*x.copies};break;
   }
   case "gpu-memory":{
    const weights=x.parameters*billion*x.bits/8*(1+x.weightOverhead/100)/GiB;
    const kv=2*x.layers*x.kvHeads*x.headDim*x.context*x.sequences*x.kvBits/8/GiB;
    const total=weights+kv+x.reserve,remaining=x.available-total;
    result={weights,kv,total,remaining,status:remaining<0?"Exceeds usable memory":remaining===0?"No estimated headroom":"Within estimated memory"};break;
   }
   case "quantization":{
    const size=(bits,overhead=0)=>x.parameters*billion*bits/8*(1+overhead/100)/GiB;
    const baselineSize=size(x.baseline,x.baselineOverhead),targetSize=size(x.target,x.targetOverhead),saved=baselineSize-targetSize;
    result={baselineSize,targetSize,saved,reduction:saved/baselineSize*100,ratio:baselineSize/targetSize,raw4:size(4),raw8:size(8),raw16:size(16)};break;
   }
   case "cloud-local-cost":{
    const requiredHours=x.demand*million/x.throughput/3600,capacity=x.throughput*x.hours*3600/million;
    const hourly=x.watts/1000*x.electricity,energy=requiredHours*hourly,fixed=x.hardware/x.months+x.other;
    const cloud=x.demand*x.cloudRate,local=fixed+energy,difference=cloud-local;
    const savingRate=x.cloudRate-hourly*million/x.throughput/3600;
    const breakEven=savingRate>0?fixed/savingRate:null;
    const capacityTolerance=Number.EPSILON*8*Math.max(Math.abs(x.demand),Math.abs(capacity));
    const breakEvenStatus=breakEven===null?(fixed===0&&savingRate===0?"Equal at all workloads":"No positive savings threshold"):breakEven-capacity>Number.EPSILON*8*Math.max(breakEven,capacity)?"Beyond local monthly capacity":"Within local monthly capacity";
    const status=x.demand-capacity>capacityTolerance?"Insufficient local capacity":Math.abs(difference)<0.005?"Projected costs differ by less than half a cent":difference>0?"Local has lower projected cost":"Cloud has lower projected cost";
    result={cloud,local,energy,requiredHours,capacity,difference,breakEven,breakEvenStatus,status};break;
   }
   case "deployment-planner":{
    if(x.peakInput<x.input)throw new Error("Peak input must cover average input.");
    if(x.outputReserve<x.out)throw new Error("Maximum planned output must cover average output.");
    const use=(id,overrides={})=>calculate(id,Object.fromEntries(definitions[id].fields.map(f=>[f.key,Object.hasOwn(overrides,f.key)?overrides[f.key]:x[f.key]])));
    const api=use("inference-cost");
    const context=use("token-context",{characters:0,charsPerToken:1,otherTokens:x.peakInput});
    const mem=use("gpu-memory");
    const rag=use("rag-storage");
    const demand=api.totalTokens/million;
    const local=use("cloud-local-cost",{demand,cloudRate:demand===0?0:api.monthly/demand});
    const nearZero=(value,scale)=>Math.abs(value)<=Number.EPSILON*16*Math.abs(scale);
    const gate=(headroom,scale)=>nearZero(headroom,scale)?"At limit":headroom<0?"Blocked":"Within estimate";
    const contextStatus=gate(context.remaining,x.context);
    const memoryStatus=gate(mem.remaining,Math.max(mem.total,x.available));
    const storageRemaining=x.storageBudget-rag.total,storageStatus=gate(storageRemaining,Math.max(x.storageBudget,rag.total));
    const capacityRemaining=x.hours-local.requiredHours,capacityStatus=gate(capacityRemaining,Math.max(x.hours,local.requiredHours));
    const concurrencyStatus=x.testedConcurrency===0?"Unverified":x.testedConcurrency<x.sequences?"Blocked":x.testedConcurrency===x.sequences?"At validated limit":"Within estimate";
    const gates=[contextStatus,memoryStatus,storageStatus,capacityStatus,concurrencyStatus];
    const verdict=gates.includes("Blocked")?"Blocked: revise configuration":gates.includes("Unverified")?"Incomplete: validate concurrency":gates.some(g=>g.startsWith("At "))?"At one or more limits: validate headroom":"Within modeled limits: benchmark before deployment";
    result={local:local.local,cloud:api.monthly,difference:api.monthly-local.local,verdict,contextStatus,contextRemaining:context.remaining,memoryStatus,memory:mem.total,memoryRemaining:mem.remaining,storageStatus,storage:rag.total,storageRemaining,capacityStatus,hoursRequired:local.requiredHours,capacityRemaining,concurrencyStatus,tokens:api.totalTokens,chunks:rag.chunks,energy:local.energy};
    break;
   }
   default:throw new Error("Unknown calculator.");
  }
  for(const value of Object.values(result))if(value!==null&&typeof value!=="string"&&!finite(value))throw new Error("Result is outside the supported numeric range.");
  return result;
 }
 function format(value,unit="",digits=2){
  if(value===null)return "No unique threshold";
  if(typeof value==="string")return value;
  const abs=Math.abs(value);
  const number=abs!==0&&(abs>=1e15||abs<10**(-digits))?value.toExponential(Math.max(2,Math.min(digits,6))):new Intl.NumberFormat("en-US",{maximumFractionDigits:digits,minimumFractionDigits:0}).format(value);
  return unit?number+" "+unit:number;
 }
 return Object.freeze({calculate,format,definitions});
}
globalThis.ToolboxMath = createMath(toolboxSpecs);

function createWorkbench(math,presets){
 function defaults(id){return Object.fromEntries(math.definitions[id].fields.map(f=>[f.key,f.value]));}
 function preset(id,index){if(!Object.hasOwn(presets,id)||!Number.isInteger(index)||index<0||index>=presets[id].length)throw Error("Unknown scenario.");const x={...defaults(id),...presets[id][index][1]};math.calculate(id,x);return x;}
 function breakdown(id,x,r){
  let rows,unit,scale,title;
  switch(id){
   case "inference-cost":rows=[["Uncached input",r.uncachedCost],["Cached input",r.cachedCost],["Output",r.outputCost]];unit="USD";scale=r.monthly;title="Monthly cost composition";break;
   case "token-context":rows=[["Text",r.textTokens],["Other input",x.otherTokens],["Output reserve",x.outputReserve],["Safety margin",Math.ceil(x.context*x.margin/100)],["Unused",Math.max(0,r.remaining)]];unit="tokens";scale=Math.max(x.context,r.reserved);title="Context allocation";break;
   case "rag-storage":rows=[["Embeddings",r.vectors],["Metadata / text",r.payload],["Index overhead",(r.vectors+r.payload)*x.overhead/100]];unit="GB";scale=r.oneCopy;title="Storage per primary copy";break;
   case "gpu-memory":rows=[["Weights",r.weights],["KV cache",r.kv],["Runtime reserve",x.reserve],["Headroom",Math.max(0,r.remaining)]];unit="GiB";scale=Math.max(r.total,x.available);title="Estimated memory allocation";break;
   case "quantization":rows=[["Baseline weights",r.baselineSize],["Target weights",r.targetSize]];unit="GiB";scale=Math.max(r.baselineSize,r.targetSize);title="Weight size comparison";break;
   case "cloud-local-cost":rows=[["Cloud API",r.cloud],["Local projected",r.local]];unit="USD";scale=Math.max(r.cloud,r.local);title="Projected monthly cost";break;
   case "deployment-planner":rows=[["Cloud API",r.cloud],["Local projected",r.local]];unit="USD";scale=Math.max(r.cloud,r.local);title="Projected monthly inference cost";break;
   default:throw Error("Unknown breakdown.");
  }
  return {title,unit,scale,rows:rows.map(([label,value])=>({label,value,share:scale>0?Math.max(0,Math.min(100,100*(value/scale))):0}))};
 }
 function compare(id,a,b){const o=math.definitions[id].outputs[0],before=a[o.key],after=b[o.key],delta=after-before;const percent=before===0?null:100*(delta/Math.abs(before));return {label:o.label,before,after,delta,percent:Number.isFinite(percent)?percent:null,unit:o.unit,digits:o.digits};}
 function report(id,current,baseline){const s=math.definitions[id];const lines=["AI ENGINEERING TOOLBOX",s.name,"https://ai.quinnfavo.com/tools/"+id+"/"];function append(name,entry){lines.push("",name+" INPUTS",...s.fields.map(f=>f.label+": "+String(entry.values[f.key])+" "+f.unit),"",name+" RESULTS",...s.outputs.map(o=>o.label+": "+math.format(entry.result[o.key],o.unit,o.digits)));}append("CURRENT",current);if(baseline){append("BASELINE",baseline);const c=compare(id,baseline.result,current.result);lines.push("","Primary result change: "+math.format(c.delta,c.unit,c.digits)+(c.percent===null?" (percentage unavailable)":" ("+math.format(c.percent,"%",2)+")"));}lines.push("","METHODOLOGY",s.formula,"","LIMITATIONS",s.limits,"","Illustrative estimate; validate with measured workloads. Raw pasted text is not included.");return lines.join("\n");}
 return Object.freeze({defaults,preset,breakdown,compare,report,presets});
}
globalThis.ToolboxWorkbench=createWorkbench(globalThis.ToolboxMath,{
  "inference-cost": [
    [
      "Prototype",
      {
        "requests": 1000,
        "input": 800,
        "cached": 0,
        "out": 300
      }
    ],
    [
      "Production API",
      {
        "requests": 100000,
        "input": 2500,
        "cached": 1000,
        "out": 700
      }
    ],
    [
      "Agent workload",
      {
        "requests": 50000,
        "input": 12000,
        "cached": 6000,
        "out": 2000
      }
    ]
  ],
  "token-context": [
    [
      "Short chat",
      {
        "characters": 4000,
        "otherTokens": 1000,
        "context": 8192,
        "outputReserve": 1024
      }
    ],
    [
      "RAG assistant",
      {
        "characters": 24000,
        "otherTokens": 4000,
        "context": 32768,
        "outputReserve": 4096
      }
    ],
    [
      "Long document",
      {
        "characters": 240000,
        "otherTokens": 8000,
        "context": 131072,
        "outputReserve": 8192
      }
    ]
  ],
  "rag-storage": [
    [
      "Small knowledge base",
      {
        "corpus": 1000000,
        "dimensions": 768,
        "copies": 1
      }
    ],
    [
      "Enterprise search",
      {
        "corpus": 100000000,
        "dimensions": 1536,
        "copies": 3
      }
    ],
    [
      "Compact embeddings",
      {
        "chunk": 1024,
        "overlap": 128,
        "dimensions": 384,
        "bytes": 2
      }
    ]
  ],
  "gpu-memory": [
    [
      "8B / 16 GiB",
      {
        "parameters": 8,
        "layers": 32,
        "available": 16
      }
    ],
    [
      "32B / 24 GiB",
      {
        "parameters": 32,
        "layers": 64,
        "available": 24
      }
    ],
    [
      "70B / 48 GiB",
      {
        "parameters": 70,
        "layers": 80,
        "available": 48
      }
    ]
  ],
  "quantization": [
    [
      "8B / 4-bit",
      {
        "parameters": 8,
        "target": 4
      }
    ],
    [
      "32B / 8-bit",
      {
        "parameters": 32,
        "target": 8
      }
    ],
    [
      "70B / 4-bit",
      {
        "parameters": 70,
        "target": 4
      }
    ]
  ],
  "cloud-local-cost": [
    [
      "Developer laptop",
      {
        "demand": 10,
        "hardware": 1000,
        "throughput": 25,
        "watts": 80,
        "hours": 120
      }
    ],
    [
      "Workstation",
      {
        "demand": 100,
        "hardware": 2500,
        "throughput": 100,
        "watts": 300,
        "hours": 720
      }
    ],
    [
      "Inference server",
      {
        "demand": 1000,
        "hardware": 10000,
        "throughput": 1000,
        "watts": 1000,
        "hours": 720
      }
    ]
  ],
  "deployment-planner": [
    [
      "Private assistant",
      {
        "requests": 10000,
        "input": 2000,
        "cached": 500,
        "out": 500,
        "peakInput": 5000,
        "outputReserve": 2048,
        "context": 8192,
        "sequences": 2,
        "testedConcurrency": 0,
        "parameters": 8,
        "layers": 32,
        "available": 16,
        "throughput": 80
      }
    ],
    [
      "Enterprise RAG",
      {
        "requests": 100000,
        "input": 4000,
        "cached": 1000,
        "out": 1000,
        "peakInput": 12000,
        "outputReserve": 4096,
        "context": 32768,
        "sequences": 4,
        "testedConcurrency": 0,
        "parameters": 32,
        "layers": 64,
        "available": 48,
        "corpus": 100000000,
        "copies": 3,
        "storageBudget": 50,
        "throughput": 300,
        "hardware": 5000
      }
    ],
    [
      "High-context service",
      {
        "requests": 50000,
        "input": 16000,
        "cached": 4000,
        "out": 2000,
        "peakInput": 48000,
        "outputReserve": 8192,
        "context": 65536,
        "sequences": 4,
        "testedConcurrency": 0,
        "parameters": 70,
        "layers": 80,
        "available": 96,
        "corpus": 50000000,
        "storageBudget": 100,
        "throughput": 200,
        "hardware": 10000
      }
    ]
  ]
});
