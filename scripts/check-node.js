const [major, minor] = process.versions.node.split('.').map(Number)
const supported = (major === 22 && minor >= 13) || major >= 24

if (!supported) {
  console.error(
    'Venture Lab requires Node.js 22.13+ in the Node 22 series or Node.js 24+. ' +
    'This terminal is using Node.js ' + process.versions.node + '.\n' +
    'Run `nvm use` in the project folder to switch to Node 22, then retry.',
  )
  process.exitCode = 1
}
