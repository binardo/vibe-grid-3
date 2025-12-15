import type { ModelId, ToolType, CellCallLog, CellMetadata } from '../types';

const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY || '';
const USE_DUMMY = !OPENAI_API_KEY;

const logApiCall = (method: string, url: string, status: number, timeMs: number, bytesOrError: number | string) => {
  const isError = typeof bytesOrError === 'string';
  console.log(
    `[OpenAI] ${method} ${url} - ${status} - ${timeMs}ms - ${isError ? `Error: ${bytesOrError}` : `${bytesOrError} bytes`}`
  );
};

const modelMapping: Record<ModelId, { model: string; reasoning_effort?: string }> = {
  'gpt-5-nano-minimal': { model: 'gpt-4o-mini', reasoning_effort: 'low' },
  'gpt-5-nano-low': { model: 'gpt-4o-mini', reasoning_effort: 'low' },
  'gpt-5-nano-medium': { model: 'gpt-4o-mini', reasoning_effort: 'medium' },
  'gpt-5-nano-high': { model: 'gpt-4o-mini', reasoning_effort: 'high' },
  'gpt-5-mini-minimal': { model: 'gpt-4o', reasoning_effort: 'low' },
  'gpt-5-mini-low': { model: 'gpt-4o', reasoning_effort: 'low' },
  'gpt-5-mini-medium': { model: 'gpt-4o', reasoning_effort: 'medium' },
  'gpt-5-mini-high': { model: 'gpt-4o', reasoning_effort: 'high' },
  'gpt-5.2-minimal': { model: 'gpt-4o', reasoning_effort: 'low' },
  'gpt-5.2-low': { model: 'gpt-4o', reasoning_effort: 'low' },
  'gpt-5.2-medium': { model: 'gpt-4o', reasoning_effort: 'medium' },
  'gpt-5.2-high': { model: 'gpt-4o', reasoning_effort: 'high' },
  'o4-mini-deep-research': { model: 'gpt-4o', reasoning_effort: 'high' },
};

const toolDefinitions: Record<ToolType, object> = {
  web_search: {
    type: 'function',
    function: {
      name: 'web_search',
      description: 'Search the web for current information',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'The search query' },
        },
        required: ['query'],
      },
    },
  },
  latest_filing: {
    type: 'function',
    function: {
      name: 'get_latest_filing',
      description: 'Get the latest SEC filing for a company',
      parameters: {
        type: 'object',
        properties: {
          company: { type: 'string', description: 'Company name or identifier' },
        },
        required: ['company'],
      },
    },
  },
  latest_earnings_call: {
    type: 'function',
    function: {
      name: 'get_latest_earnings_call',
      description: 'Get the latest earnings call transcript for a company',
      parameters: {
        type: 'object',
        properties: {
          company: { type: 'string', description: 'Company name or identifier' },
        },
        required: ['company'],
      },
    },
  },
  latest_broker_reports: {
    type: 'function',
    function: {
      name: 'get_latest_broker_reports',
      description: 'Get the latest broker research reports for a company',
      parameters: {
        type: 'object',
        properties: {
          company: { type: 'string', description: 'Company name or identifier' },
        },
        required: ['company'],
      },
    },
  },
  file_upload: {
    type: 'function',
    function: {
      name: 'read_uploaded_file',
      description: 'Read content from an uploaded file',
      parameters: {
        type: 'object',
        properties: {
          file_id: { type: 'string', description: 'The file identifier' },
        },
        required: ['file_id'],
      },
    },
  },
};

interface StreamCallbacks {
  onChunk: (chunk: string) => void;
  onComplete: (metadata: CellMetadata, callLog: CellCallLog) => void;
  onError: (error: string, callLog?: CellCallLog) => void;
}

const generateDummyResponse = async (
  prompt: string,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> => {
  const responses = [
    `Based on my analysis of the provided information, here are the key findings:\n\n1. **Financial Performance**: The company has shown strong revenue growth of 15% year-over-year, driven primarily by expansion in cloud services and enterprise solutions.\n\n2. **Market Position**: The company maintains a leading position in its core markets, with increasing market share in emerging segments.\n\n3. **Strategic Initiatives**: Recent investments in AI and machine learning capabilities are expected to drive future growth.\n\n4. **Risk Factors**: Key risks include regulatory changes, competitive pressure, and macroeconomic uncertainty.\n\nOverall, the outlook remains positive with strong fundamentals supporting continued growth.`,
    `The quarterly results demonstrate solid execution across all business segments:\n\n**Revenue Highlights**:\n- Total revenue increased 12% to $52.4 billion\n- Cloud services revenue grew 28% to $21.5 billion\n- Operating margin expanded 150 basis points\n\n**Key Developments**:\n- Launched new AI-powered products\n- Expanded partnership ecosystem\n- Completed strategic acquisition\n\n**Guidance**:\nManagement raised full-year guidance, reflecting confidence in continued momentum.`,
    `Competitive Analysis Summary:\n\nThe company faces competition from several major players in the market. Key competitive dynamics include:\n\n1. **Technology Leadership**: Maintains advantage through R&D investments\n2. **Scale Benefits**: Large customer base provides data and distribution advantages\n3. **Ecosystem Lock-in**: Integrated product suite creates switching costs\n\nHowever, emerging competitors are gaining traction in specific segments, requiring continued innovation and investment.`,
  ];

  const response = responses[Math.floor(Math.random() * responses.length)];
  const words = response.split(' ');
  
  let output = '';
  const startTime = Date.now();
  
  for (let i = 0; i < words.length; i += 3) {
    if (signal?.aborted) {
      callbacks.onError('Request cancelled');
      return;
    }
    
    const chunk = words.slice(i, i + 3).join(' ') + ' ';
    output += chunk;
    callbacks.onChunk(chunk);
    await new Promise((r) => setTimeout(r, 50 + Math.random() * 50));
  }

  const metadata: CellMetadata = {
    model: 'gpt-5-nano-low',
    tokensIn: Math.floor(prompt.length / 4),
    tokensOut: Math.floor(output.length / 4),
    dateTime: new Date().toISOString(),
    cost: 0.001,
    toolsUsed: [],
    executionCount: 1,
  };

  const callLog: CellCallLog = {
    request: {
      method: 'POST',
      url: 'https://api.openai.com/v1/responses',
      headers: { 'Content-Type': 'application/json' },
      body: { model: 'gpt-4o-mini', input: prompt },
    },
    response: {
      status: 200,
      headers: {},
      body: { output: [{ type: 'message', content: [{ type: 'output_text', text: output }] }] },
    },
  };

  logApiCall('POST', 'https://api.openai.com/v1/responses (dummy)', 200, Date.now() - startTime, output.length);
  callbacks.onComplete(metadata, callLog);
};

export const openaiService = {
  async streamCompletion(
    prompt: string,
    modelId: ModelId,
    tools: ToolType[],
    callbacks: StreamCallbacks,
    signal?: AbortSignal
  ): Promise<void> {
    if (USE_DUMMY) {
      return generateDummyResponse(prompt, callbacks, signal);
    }

    const startTime = Date.now();
    const modelConfig = modelMapping[modelId];
    const toolDefs = tools.map((t) => toolDefinitions[t]);

    const requestBody = {
      model: modelConfig.model,
      input: prompt,
      stream: true,
      ...(toolDefs.length > 0 && { tools: toolDefs }),
      ...(modelConfig.reasoning_effort && { reasoning: { effort: modelConfig.reasoning_effort } }),
    };

    const callLog: CellCallLog = {
      request: {
        method: 'POST',
        url: 'https://api.openai.com/v1/responses',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer [REDACTED]',
        },
        body: requestBody,
      },
      response: {
        status: 0,
        headers: {},
        body: null,
      },
    };

    try {
      const response = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify(requestBody),
        signal,
      });

      callLog.response.status = response.status;

      if (!response.ok) {
        const errorText = await response.text();
        logApiCall('POST', 'https://api.openai.com/v1/responses', response.status, Date.now() - startTime, errorText);
        callbacks.onError(`API error: ${response.status} - ${errorText}`, callLog);
        return;
      }

      if (!response.body) {
        logApiCall('POST', 'https://api.openai.com/v1/responses', response.status, Date.now() - startTime, 'No response body');
        callbacks.onError('No response body', callLog);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullOutput = '';
      let tokensIn = 0;
      let tokensOut = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter((line) => line.startsWith('data: '));

        for (const line of lines) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            
            if (parsed.type === 'response.output_text.delta') {
              const text = parsed.delta || '';
              fullOutput += text;
              callbacks.onChunk(text);
            }
            
            if (parsed.usage) {
              tokensIn = parsed.usage.input_tokens || 0;
              tokensOut = parsed.usage.output_tokens || 0;
            }
          } catch {
            // Skip malformed JSON
          }
        }
      }

      if (fullOutput.length === 0) {
        logApiCall('POST', 'https://api.openai.com/v1/responses', response.status, Date.now() - startTime, 'Zero tokens streamed');
        callbacks.onError('Response completed with zero tokens', callLog);
        return;
      }

      const metadata: CellMetadata = {
        model: modelId,
        tokensIn,
        tokensOut,
        dateTime: new Date().toISOString(),
        cost: (tokensIn * 0.00001 + tokensOut * 0.00003),
        toolsUsed: tools,
        executionCount: 1,
      };

      callLog.response.body = { output: fullOutput };
      logApiCall('POST', 'https://api.openai.com/v1/responses', response.status, Date.now() - startTime, fullOutput.length);
      callbacks.onComplete(metadata, callLog);
    } catch (error) {
      if (signal?.aborted) {
        callbacks.onError('Request cancelled');
        return;
      }
      const errorMsg = error instanceof Error ? error.message : String(error);
      logApiCall('POST', 'https://api.openai.com/v1/responses', 0, Date.now() - startTime, errorMsg);
      callbacks.onError(errorMsg, callLog);
    }
  },

  async generateColumnName(prompt: string): Promise<string> {
    if (USE_DUMMY) {
      await new Promise((r) => setTimeout(r, 500));
      const names = ['Earnings Analysis', 'Competitor Review', 'Market Outlook', 'Risk Assessment', 'Growth Drivers'];
      return names[Math.floor(Math.random() * names.length)];
    }

    try {
      const response = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          input: `Generate a short, descriptive column name (2-4 words) for a prompt that does the following: "${prompt.slice(0, 200)}". Return only the column name, nothing else.`,
        }),
      });

      if (!response.ok) {
        return 'New Column';
      }

      const data = await response.json();
      const name = data.output?.[0]?.content?.[0]?.text || 'New Column';
      return name.trim().slice(0, 50);
    } catch {
      return 'New Column';
    }
  },
};

export default openaiService;
