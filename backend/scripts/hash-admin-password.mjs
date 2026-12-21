import bcrypt from 'bcryptjs'

const input = process.stdin
if (!input.isTTY || typeof input.setRawMode !== 'function') {
  console.error('Execute este comando em um terminal interativo.')
  process.exit(1)
}

let password = ''
let finished = false

function finishInput() {
  if (finished) return
  finished = true
  input.setRawMode(false)
  input.pause()
}

process.stdout.write('Senha administrativa (entrada oculta): ')
input.setEncoding('utf8')
input.setRawMode(true)
input.resume()
input.on('data', async (chunk) => {
  for (const character of chunk) {
    if (character === '\u0003') {
      finishInput()
      password = ''
      process.stdout.write('\n')
      process.exit(130)
    }

    if (character === '\r' || character === '\n') {
      finishInput()
      const byteLength = Buffer.byteLength(password, 'utf8')
      if (byteLength < 12 || byteLength > 72) {
        password = ''
        console.error('\nUse uma senha entre 12 e 72 bytes UTF-8.')
        process.exitCode = 1
        return
      }

      const hash = await bcrypt.hash(password, 12)
      password = ''
      process.stdout.write(
        `\nAdicione este hash a ADMIN_PASSWORD_HASH em backend/.env:\n${hash}\n`,
      )
      return
    }

    if (character === '\u007f' || character === '\b') {
      password = Array.from(password).slice(0, -1).join('')
    } else if (character === '\u0015') {
      password = ''
    } else if (character >= ' ') {
      password += character
    }
  }
})
