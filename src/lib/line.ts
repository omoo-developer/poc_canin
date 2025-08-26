export async function sendLineServiceMsg(lineUserId: string, text: string) {
  console.log(`[LINE] to ${lineUserId}: ${text}`);
}
