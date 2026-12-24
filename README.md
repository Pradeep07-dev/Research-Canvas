# Research Canvas

A visual AI-powered workspace for discovering research papers,
organizing ideas, and exploring connections across literature.

Research Canvas combines an interactive node-based canvas,
paper management, and contextual AI conversations in a single
research workspace.

## Live Demo

[Research Canvas](https://research-canvas-two.vercel.app/)

## Why I Built This

While exploring products like Elicit, I became interested in
how research could move beyond traditional search results,
documents, and chat interfaces.

I wanted to build a workspace where researchers could organize
papers visually, connect related ideas, and use AI to explore
the relationships between them.

The project focuses primarily on frontend engineering,
interactive interfaces, state management, and practical
AI integration, with a lightweight backend for authentication
and workspace persistence.

## Features

### Interactive Research Canvas

- Drag, connect, edit, and organize research nodes.
- Create paper, insight, question, note, and cluster nodes.
- Define relationships between research items.
- Pan, zoom, select, and navigate using canvas controls.
- Automatically save workspace changes.

### Paper Discovery and Import

- Search research papers using the OpenAlex API.
- Import research paper metadata and abstracts.
- Import and extract text from PDF documents.
- Manually add research papers.
- Browse imported papers through a shared paper library.

### Contextual AI Assistant

- Streaming AI responses using Google Gemini.
- Split-view canvas and AI assistant.
- Select specific research nodes as conversation context.
- Automatically use a limited set of nodes from the active
  workspace when no manual context is selected.
- Explore connected research using graph traversal.
- Save AI responses as insight nodes.

### Multiple Workspace Views

- Canvas: visually organize and connect research.
- Table: compare findings across selected research papers.
- List: manage reading progress and research status.

All three views use the same underlying workspace data.

### Workspace Management

- Create, rename, and delete workspaces.
- Explore a preconfigured example workspace.
- Email and password authentication.
- PostgreSQL-backed workspace persistence.
- Responsive desktop and mobile layouts.

## Tech Stack

| Layer            | Technologies                           |
| ---------------- | -------------------------------------- |
| Frontend         | Next.js, React, TypeScript             |
| Styling          | Tailwind CSS, Lucide React             |
| Canvas           | React Flow                             |
| State Management | Zustand                                |
| Backend          | Next.js Server Actions, Route Handlers |
| Database         | PostgreSQL, Drizzle ORM                |
| Authentication   | Auth.js, bcryptjs                      |
| AI               | Google Gemini                          |
| Paper Discovery  | OpenAlex API                           |
| PDF Processing   | PDF.js                                 |
| Validation       | Zod                                    |

## Project Structure

```text
src/
├── app/             # Pages, layouts and API routes
├── components/      # Shared UI and application components
├── store/           # Canvas and research conversation state
├── lib/
│   ├── actions/     # Workspace and graph server actions
│   ├── ai/          # AI streaming and research context
│   └── validations/ # Input validation
├── db/              # Database connection and schema
├── data/            # Example workspace data
├── types/           # TypeScript declarations
└── auth.ts          # Authentication configuration
```

## Technical Highlights

- Custom React Flow nodes and typed research relationships.
- Shared Zustand state across canvas, table, and list views.
- Breadth-first traversal for connected research context.
- Streaming AI responses using Server-Sent Events.
- Debounced workspace autosave.
- Client-side PDF text extraction.
- Responsive canvas controls and CSS container queries.
- Authenticated workspace access and server-side validation.

## Getting Started

### Prerequisites

- Node.js 22.13 or newer in the Node.js 22 release line
  (or Node.js 24)
- PostgreSQL database
- Gemini API key
- OpenAlex API key

### 1. Clone the repository

```bash
git clone https://github.com/Pradeep07-dev/Research-Canvas.git
cd Research-Canvas
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

Provide the required values in `.env.local`.

Generate an authentication secret using:

```bash
openssl rand -base64 32
```

### 4. Set up a fresh development database

```bash
npx drizzle-kit push
```

### 5. Start the application

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Architectural Decisions

### 1. Shared State Across Multiple Workspace Views

I chose Zustand as a shared source of truth for research
nodes and connections instead of maintaining separate state
for the Canvas, Table, and List views.

All three views represent the same research data in different
ways. Maintaining separate state would introduce unnecessary
synchronization logic and could lead to inconsistent data
when switching between views.

With this approach, updating a paper's reading status in
the List view is also reflected in the Canvas and Table views.

The trade-off is that shared state needs to be structured
carefully to avoid unnecessary component re-renders.

### 2. Graph-Based AI Context Instead of Vector Search

Instead of introducing embeddings, a vector database, or
a separate retrieval pipeline, I chose to use the existing
research graph to provide context to the AI assistant.

When a user selects research nodes and enables connected
context, the application uses breadth-first search (BFS)
to discover related nodes through their connections.

The traversal is limited to two levels and six additional
connected nodes. This helps keep the context focused and
limits the amount of data sent to the AI model.

I chose this approach because the relationships created
by researchers already provide meaningful context about
how their research items are connected.

The trade-off is that relevant but unconnected papers
may be missed. Semantic search could address this in a
future version.

### 3. Client-Side Updates with Debounced Server Persistence

I wanted canvas interactions to remain responsive without
making a database request on every node movement or edit.

Changes are applied immediately to the Zustand store.
The autosave mechanism waits for one second of inactivity
before persisting the updated workspace to PostgreSQL.

The graph is saved as a complete snapshot inside a database
transaction, keeping the persistence logic straightforward
and ensuring nodes and their connections are saved together.

The trade-off is that saving the entire graph becomes less
efficient as workspaces grow. Incremental updates would
be a better approach for significantly larger workspaces
or real-time collaboration.

## Current Limitations

- AI conversations are kept in memory rather than stored
  permanently in the database.
- PDF import supports text-based PDFs, not scanned documents.
- AI-generated findings require user verification.
- Real-time collaboration is not currently supported.

## Future Improvements

- Persistent conversation history.
- Collaborative research workspaces.
- Improved citation tracking.
- Workspace version history.

## Author

Pradeep Reddy

- [Portfolio](https://my-portfolio-4raa.vercel.app/)
- [GitHub](https://github.com/Pradeep07-dev)
- [LinkedIn](https://www.linkedin.com/in/pradeep-reddy-1461201b3/)
