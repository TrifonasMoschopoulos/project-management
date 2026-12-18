export function unwrapMessage(channel: string, message: string): string {
  const prefix = `Error invoking remote method '${channel}': `
  if (!message.startsWith(prefix)) return message

  const rest = message.slice(prefix.length)
  const separator = rest.indexOf(': ')
  return separator === -1 ? rest : rest.slice(separator + 2)
}
