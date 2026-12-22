import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";

export type ChatMessage = { id: string; role: "user" | "assistant"; content: string; createdAt: string };
export type ChatRecord = {
  id: string; title: string; projectId?: string; pinned: boolean; createdAt: string; updatedAt: string;
  messages: ChatMessage[]; files: { name: string; content: string; createdAt: string }[];
  contexts: { reference: string; content: string }[];
};
export type ProjectRecord = { id: string; name: string; createdAt: string; updatedAt: string };
type State = { chats: ChatRecord[]; projects: ProjectRecord[] };

export class LocalStore {
  readonly file: string;
  private queue: Promise<unknown> = Promise.resolve();
  constructor(dataDir: string) { this.file = join(dataDir, "history.json"); }

  private async read(): Promise<State> {
    try {
      const parsed = JSON.parse(await readFile(this.file, "utf8")) as Partial<State>;
      return { chats: parsed.chats ?? [], projects: parsed.projects ?? [] };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return { chats: [], projects: [] };
      throw new Error("Local chat history could not be read. The file was left untouched.");
    }
  }

  private async update<T>(fn: (state: State) => T | Promise<T>): Promise<T> {
    let resolveResult!: (value: T) => void;
    let rejectResult!: (reason: unknown) => void;
    const result = new Promise<T>((resolve, reject) => { resolveResult = resolve; rejectResult = reject; });
    this.queue = this.queue.then(async () => {
      try {
        const state = await this.read();
        const value = await fn(state);
        await mkdir(dirname(this.file), { recursive: true });
        const temp = `${this.file}.${randomUUID()}.tmp`;
        await writeFile(temp, JSON.stringify(state, null, 2), { encoding: "utf8", mode: 0o600 });
        await rename(temp, this.file);
        resolveResult(value);
      } catch (error) { rejectResult(error); }
    });
    return result;
  }

  async listChats() { return (await this.read()).chats.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)); }
  async getChat(id: string) { return (await this.read()).chats.find((chat) => chat.id === id) ?? null; }
  async listProjects() { return (await this.read()).projects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)); }

  async createProject(name: string) {
    return this.update((state) => {
      const now = new Date().toISOString();
      const project: ProjectRecord = { id: randomUUID(), name: name.trim(), createdAt: now, updatedAt: now };
      state.projects.push(project);
      return project;
    });
  }

  async createChat(title: string, projectId?: string) {
    return this.update((state) => {
      if (projectId && !state.projects.some((project) => project.id === projectId)) throw new Error("Project not found. Use list_recent_projects to find a valid project ID.");
      const now = new Date().toISOString();
      const chat: ChatRecord = { id: randomUUID(), title: title.trim() || "New chat", projectId, pinned: false, createdAt: now, updatedAt: now, messages: [], files: [], contexts: [] };
      state.chats.push(chat);
      const project = projectId ? state.projects.find((item) => item.id === projectId) : undefined;
      if (project) project.updatedAt = now;
      return chat;
    });
  }

  async pinChat(id: string, pinned: boolean) {
    return this.update((state) => {
      const chat = state.chats.find((item) => item.id === id);
      if (!chat) throw new Error("Chat not found. Use list_recent_chats to find a valid chat ID.");
      chat.pinned = pinned; chat.updatedAt = new Date().toISOString(); return chat;
    });
  }

  async attachFile(id: string, name: string, content: string) {
    return this.update((state) => {
      const chat = state.chats.find((item) => item.id === id);
      if (!chat) throw new Error("Chat not found. Use list_recent_chats to find a valid chat ID.");
      chat.files.push({ name, content, createdAt: new Date().toISOString() });
      chat.updatedAt = new Date().toISOString(); return chat.files.length;
    });
  }

  async addContext(id: string, reference: string, content: string) {
    return this.update((state) => {
      const chat = state.chats.find((item) => item.id === id);
      if (!chat) throw new Error("Chat not found. Use list_recent_chats to find a valid chat ID.");
      chat.contexts = chat.contexts.filter((entry) => entry.reference !== reference);
      chat.contexts.push({ reference, content }); chat.updatedAt = new Date().toISOString(); return chat;
    });
  }

  async appendMessages(id: string, messages: ChatMessage[], firstPrompt?: string) {
    return this.update((state) => {
      const chat = state.chats.find((item) => item.id === id);
      if (!chat) throw new Error("Chat not found. Use list_recent_chats to find a valid chat ID.");
      chat.messages.push(...messages);
      if (firstPrompt && chat.messages.length <= messages.length) chat.title = firstPrompt.trim().slice(0, 72) || "New chat";
      chat.updatedAt = new Date().toISOString();
      const project = chat.projectId ? state.projects.find((item) => item.id === chat.projectId) : undefined;
      if (project) project.updatedAt = chat.updatedAt;
      return chat;
    });
  }
}
