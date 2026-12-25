const { spawn } = require("node:child_process")

const npmCli = process.env.npm_execpath
const npmCommand = npmCli
  ? process.execPath
  : process.platform === "win32"
    ? "npm.cmd"
    : "npm"
const npmArgs = npmCli ? [npmCli] : []
const npmOptions = !npmCli && process.platform === "win32" ? { shell: true } : {}
const services = [
  { name: "backend", args: ["--prefix", "backend", "start"] },
  { name: "frontend", args: ["--prefix", "frontend", "run", "dev"] },
]

let stopping = false
let exitCode = 0
let closedChildren = 0
const children = services.map(({ args }) =>
  spawn(npmCommand, [...npmArgs, ...args], { stdio: "inherit", ...npmOptions }),
)

function stop(code = 0) {
  if (stopping) return
  stopping = true
  exitCode = code

  for (const child of children) {
    if (child.exitCode === null) child.kill("SIGTERM")
  }
}

for (const [index, child] of children.entries()) {
  child.on("error", (error) => {
    console.error(`Unable to start ${services[index].name}: ${error.message}`)
    stop(1)
  })
  child.on("exit", (code, signal) => {
    if (!stopping) {
      console.error(
        `${services[index].name} stopped${signal ? ` after ${signal}` : ` with exit code ${code}`}.`,
      )
      stop(code === 0 ? 1 : code || 1)
    }
  })
  child.on("close", () => {
    closedChildren += 1
    if (closedChildren === children.length) {
      process.exit(exitCode)
    }
  })
}

process.on("SIGINT", () => stop(0))
process.on("SIGTERM", () => stop(0))
