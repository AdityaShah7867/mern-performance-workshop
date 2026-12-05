# Claude Code skills for students

A small set of skills for people who are still learning to program and use an AI coding assistant.

A skill is a folder with a `SKILL.md` file. It gives the assistant standing instructions for one kind of task. These were picked for one reason: they make the assistant write less, explain more, or criticise your work. None of them is here to produce more code faster.

## Skills in this branch

| Skill | What it does | Why it helps while learning |
| --- | --- | --- |
| [`ponytail`](skills/ponytail/SKILL.md) | Forces the smallest solution that works: standard library first, no extra layers | Small code is code you can read, explain and debug yourself |
| [`ponytail-review`](skills/ponytail-review/SKILL.md) | Reviews code only for over-engineering and lists what to delete | Builds the habit of removing code |
| [`frontend-design`](skills/frontend-design/SKILL.md) | Guidance for interfaces that do not look like a template | Your project stops looking like every other AI-built app |

## Install

Copy the skill folders into your Claude Code skills folder.

For every project on your machine:

```bash
mkdir -p ~/.claude/skills && cp -R skills/* ~/.claude/skills/
```

For one project only, run this from this folder and replace the path:

```bash
mkdir -p /path/to/your-project/.claude/skills && cp -R skills/* /path/to/your-project/.claude/skills/
```

Start a new Claude Code session afterwards. Type `/ponytail` to turn it on, or just ask for "the simplest solution".

## Already built in

Recent versions of Claude Code ship these commands. There is nothing to install.

| Command | What it does | When to use it |
| --- | --- | --- |
| `/code-review` | Reviews your current changes for bugs | Before you show your work to anyone |
| `/security-review` | Reviews your changes for security holes | Before you deploy, and after the security session |
| `/simplify` | Cleans up changed code for reuse and clarity | After a feature works |
| `/init` | Writes a `CLAUDE.md` that describes your project | Once, at the start of a project |

If a command is missing, update Claude Code.

## Two habits that matter more than any skill

**1. Make the assistant teach.** Add this to the `CLAUDE.md` file in your project:

```markdown
- Explain every change before you make it.
- Before running code, ask me to predict the output.
- When I ask for a fix, show me where the bug is first and let me try.
- Never add a dependency without telling me what it does and what the alternative is.
```

If your version of Claude Code has a Learning output style, turn it on as well. It explains as it goes and leaves parts for you to write.

**2. Ask the two workshop questions about every endpoint.**

> This collection will have 100,000 documents. What will be slow in this endpoint, and which indexes does it need?

> Act as an attacker who is logged in as a normal user. How would you misuse this endpoint, and what should the server check?

## Licences and credit

I did not write these skills. They are collected here so they are easy to find.

- `ponytail` is published under the MIT licence, as stated in its skill file. `ponytail-review` belongs to the same set and carries no licence line of its own.
- `frontend-design` is published under the Apache License 2.0. The full text is in [`skills/frontend-design/LICENSE.txt`](skills/frontend-design/LICENSE.txt).

The skill files are unchanged.

## Other branches in this repository

- `main`: the performance workshop demo
- `security-workshop`: the security workshop demo
