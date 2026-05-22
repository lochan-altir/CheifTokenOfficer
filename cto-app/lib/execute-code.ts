import { execFile } from 'child_process';
import { promisify } from 'util';
import vm from 'vm';
import ts from 'typescript';

const execFileAsync = promisify(execFile);

const EXEC_TIMEOUT_MS = 8000;

function runJavaScript(code: string): { output: string; error: string | null } {
  const logs: string[] = [];
  const module = { exports: {} as Record<string, unknown> };
  const exports = module.exports;
  const sandbox: Record<string, unknown> = {
    console: {
      log: (...args: unknown[]) => logs.push(args.map(formatValue).join(' ')),
      error: (...args: unknown[]) => logs.push(args.map(formatValue).join(' ')),
      warn: (...args: unknown[]) => logs.push(args.map(formatValue).join(' ')),
      info: (...args: unknown[]) => logs.push(args.map(formatValue).join(' ')),
    },
    module,
    exports,
    setTimeout,
    setInterval,
    clearTimeout,
    clearInterval,
    JSON,
    Math,
    Date,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Map,
    Set,
    Promise,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
  };

  try {
    const context = vm.createContext(sandbox);
    const script = new vm.Script(code, { filename: 'candidate-code.js' });
    script.runInContext(context, { timeout: EXEC_TIMEOUT_MS });
    return { output: logs.join('\n'), error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { output: logs.join('\n'), error: message };
  }
}

function formatValue(v: unknown): string {
  if (typeof v === 'object' && v !== null) {
    try {
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  }
  return String(v);
}

function transpileTypeScript(code: string): { js: string; error: string | null } {
  try {
    const result = ts.transpileModule(code, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
      },
    });
    return { js: result.outputText, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { js: '', error: message };
  }
}

async function runPython(code: string): Promise<{ output: string; error: string | null }> {
  try {
    const { stdout, stderr } = await execFileAsync('python3', ['-c', code], {
      timeout: EXEC_TIMEOUT_MS,
      maxBuffer: 1024 * 1024,
    });
    return { output: stdout, error: stderr.trim() || null };
  } catch (err: unknown) {
    const execErr = err as { code?: string; killed?: boolean; stderr?: string; stdout?: string; message?: string };
    if (execErr.code === 'ENOENT') {
      return {
        output: '',
        error: 'Python is not available on this server. Use JavaScript for runnable code, or run the app locally with python3 installed.',
      };
    }
    const stderr = typeof execErr.stderr === 'string' ? execErr.stderr.trim() : '';
    const stdout = typeof execErr.stdout === 'string' ? execErr.stdout : '';
    const message = stderr || execErr.message || 'Python execution failed';
    return { output: stdout, error: message };
  }
}

export async function executeCodeLocally(
  code: string,
  language: string,
): Promise<{ output: string; error: string | null }> {
  const lang = language.toLowerCase();

  if (lang === 'typescript' || lang === 'ts') {
    const { js, error } = transpileTypeScript(code);
    if (error) return { output: '', error };
    return runJavaScript(js);
  }

  if (lang === 'javascript' || lang === 'js') {
    return runJavaScript(code);
  }

  if (lang === 'python' || lang === 'py') {
    return runPython(code);
  }

  return { output: '', error: `Unsupported language: ${language}` };
}

const PISTON_API = 'https://emkc.org/api/v2/piston/execute';

const PISTON_LANGUAGE_MAP: Record<string, { language: string; version: string }> = {
  javascript: { language: 'javascript', version: '18.15.0' },
  js: { language: 'javascript', version: '18.15.0' },
  typescript: { language: 'typescript', version: '5.0.3' },
  ts: { language: 'typescript', version: '5.0.3' },
  python: { language: 'python', version: '3.10.0' },
  py: { language: 'python', version: '3.10.0' },
};

export async function executeCodeViaPiston(
  code: string,
  language: string,
): Promise<{ output: string; error: string | null; pistonUnavailable?: boolean }> {
  const lang = language.toLowerCase();
  const pistonLang = PISTON_LANGUAGE_MAP[lang] || { language: 'javascript', version: '18.15.0' };
  const token = process.env.PISTON_API_TOKEN;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(PISTON_API, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      language: pistonLang.language,
      version: pistonLang.version,
      files: [{ content: code }],
      stdin: '',
      args: [],
      run_timeout: 5000,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    const whitelistBlocked = response.status === 401 || body.toLowerCase().includes('whitelist');
    return {
      output: '',
      error: whitelistBlocked
        ? 'Remote code runner unavailable (using local runner).'
        : `Piston API error (${response.status})`,
      pistonUnavailable: whitelistBlocked,
    };
  }

  const result = await response.json();
  const output = result.run?.stdout || '';
  const stderr = result.run?.stderr || '';
  const failed = result.run?.code !== 0 && result.run?.code !== undefined;
  return { output, error: failed ? stderr || `Process exited with code ${result.run?.code}` : stderr || null };
}

export async function executeCode(
  code: string,
  language: string,
): Promise<{ output: string; error: string | null }> {
  const lang = language.toLowerCase();

  if (lang === 'html') {
    return { output: '', error: null };
  }

  // Local runner — public Piston API is whitelist-only as of Feb 2026
  if (process.env.PISTON_API_TOKEN) {
    const remote = await executeCodeViaPiston(code, language);
    if (!remote.pistonUnavailable) {
      return { output: remote.output, error: remote.error };
    }
  }

  return executeCodeLocally(code, language);
}
