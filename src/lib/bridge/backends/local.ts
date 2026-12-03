import { spawn } from 'node:child_process'
import path from 'node:path'
import { buildUserText } from './api'
import { extractJson, type BridgeBackend, type BridgeRequest, type BridgeResponse } from './types'

const TIMEOUT_MS = 240_000

/**
 * Runs through the Claude Code CLI already installed and logged in on this
 * machine, so no API key is needed.
 *
 * Development and demo only: a Claude Code subscription is not licensed to
 * serve an application's end users. Switch BRIDGE_BACKEND to "api" before
 * real customers use this.
 */
export const localBackend: BridgeBackend = {
  name: 'local',

  available: () => process.platform !== undefined,

  unavailableReason: () =>
    'The Claude Code CLI could not be started. Check that `claude` is on PATH and logged in.',

  async run(req: BridgeRequest): Promise<BridgeResponse> {
    // With an image the CLI has to read it off disk, so it runs in that
    // folder with Read allowed. A text-only call needs no tools at all.
    const cwd = req.image ? path.dirname(req.image.path) : process.cwd()
    const args = ['-p', '--output-format', 'json', '--max-turns', '4']
    if (req.image) args.push('--allowedTools', 'Read')

    const prompt = [
      req.system,
      '',
      '---',
      '',
      ...(req.image
        ? [`Read the image file "${path.basename(req.image.path)}" in the current directory, then answer.`, '']
        : []),
      buildUserText(req.userText, req.instruction),
      '',
      'Reply with ONLY a JSON object in exactly this shape, and no other text:',
      req.jsonShape,
    ].join('\n')

    // The prompt goes in on stdin, never as an argv: on Windows a long
    // multi-line argument is mangled by the shell and the CLI then answers
    // something unrelated instead of JSON.
    const { stdout } = await runCli(args, cwd, prompt)

    const envelope = JSON.parse(stdout) as {
      is_error?: boolean
      result?: string
      modelUsage?: Record<string, { inputTokens?: number; outputTokens?: number }>
    }
    if (envelope.is_error || typeof envelope.result !== 'string') {
      throw new Error('Claude Code returned an error envelope')
    }

    const models = Object.entries(envelope.modelUsage ?? {})
    const totals = models.reduce(
      (acc, [, u]) => ({
        input: acc.input + (u.inputTokens ?? 0),
        output: acc.output + (u.outputTokens ?? 0),
      }),
      { input: 0, output: 0 },
    )

    return {
      json: extractJson(envelope.result),
      model: models.map(([m]) => m).join(', ') || 'claude-code',
      inputTokens: totals.input,
      outputTokens: totals.output,
    }
  },
}

function runCli(args: string[], cwd: string, prompt: string): Promise<{ stdout: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn('claude', args, {
      cwd,
      shell: process.platform === 'win32',
      windowsHide: true,
      env: {
        ...process.env,
        // a key in the environment would silently bill the API instead of
        // using the logged-in Claude Code session
        ANTHROPIC_API_KEY: '',
      },
    })

    let stdout = ''
    let stderr = ''
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error('Claude Code timed out'))
    }, TIMEOUT_MS)

    child.stdin.on('error', () => {})
    child.stdin.write(prompt)
    child.stdin.end()

    child.stdout.on('data', (d) => (stdout += d.toString()))
    child.stderr.on('data', (d) => (stderr += d.toString()))
    child.on('error', (e) => {
      clearTimeout(timer)
      reject(e)
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      if (code !== 0) return reject(new Error(`claude exited ${code}: ${stderr.slice(0, 400)}`))
      resolve({ stdout })
    })
  })
}
