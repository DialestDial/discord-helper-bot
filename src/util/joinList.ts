import { Message } from "discord.js";

const header = "\n\n**Elfs Joined:**";
const queues = new Map<string, Promise<unknown>>();
const noPing = { allowedMentions: { parse: [], repliedUser: false } };

async function tempReply(message: Message, content: string) {
  const r = await message.reply({ content, ...noPing });
  setTimeout(() => r.delete().catch(() => {}), 10000);
}

export = async (message: Message, requestsChannelId: string) => {
  const thread = message.channel;
  const { content } = message;
  if (!thread.isThread() || thread.parentId !== requestsChannelId) return;
  if (content !== "!l" && content !== "!j" && !content.startsWith("!j ")) return;

  // One edit at a time per thread, so two people joining at once don't overwrite each other
  const run = (queues.get(thread.id) ?? Promise.resolve()).then(async () => {
    const first = (
      await thread.messages.fetch({ after: thread.id, limit: 1 })
    ).first();
    if (
      first?.author.id !== message.client.user.id ||
      !first.content.includes("Click here to enter the checklist template")
    )
      return message.reply({ content: "This thread has no checklist message.", ...noPing });

    const [top, list = ""] = first.content.split(header);
    const members = new Map<string, string>();
    for (const line of list.split("\n")) {
      const m = line.match(/^- <@(\d+)>(?: — (.*))?$/);
      if (m) members.set(m[1], m[2] ?? "");
    }

    const id = message.author.id;
    if (content === "!l") {
      if (!members.delete(id))
        return tempReply(message, "You're not on the list.");
    } else {
      const input = content.slice(2).trim();
      const old = members.get(id) ?? "";
      let text = old;
      if (input.startsWith(">>")) text = `${old} ${input.slice(2)}`;
      else if (input.startsWith(">")) text = input.slice(1);
      else if (input) text = input;
      members.set(id, text.replace(/\s+/g, " ").trim().slice(0, 100));
    }

    const lines = [...members].map(
      ([id, text]) => `- <@${id}>${text ? ` — ${text}` : ""}`,
    );
    const newContent = lines.length
      ? `${top}${header}\n${lines.join("\n")}`
      : top;
    if (newContent.length > 2000)
      return message.reply({ content: "The list is full.", ...noPing });

    await first.edit(newContent);
    await message.react("✅").catch(() => {});
  });

  const tail = run.catch(() => {});
  queues.set(thread.id, tail);
  tail.then(() => queues.get(thread.id) === tail && queues.delete(thread.id));
  await run;
};
