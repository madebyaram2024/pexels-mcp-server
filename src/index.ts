import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { createClient } from "pexels";
import { z } from "zod";

const API_KEY = process.env.PEXELS_API_KEY;

if (!API_KEY) {
  console.error("Error: PEXELS_API_KEY environment variable is required");
  process.exit(1);
}

const client = createClient(API_KEY);

const server = new Server(
  {
    name: "pexels-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

const SEARCH_PHOTOS_TOOL: Tool = {
  name: "pexels_search_photos",
  description: "Search for photos on Pexels",
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description: "The search query (e.g., 'nature', 'office')",
      },
      per_page: {
        type: "number",
        description: "Number of results to return (default: 10, max: 80)",
        default: 10,
      },
      page: {
        type: "number",
        description: "Page number for pagination",
        default: 1,
      },
    },
    required: ["query"],
  },
};

const SEARCH_VIDEOS_TOOL: Tool = {
  name: "pexels_search_videos",
  description: "Search for videos on Pexels",
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description: "The search query (e.g., 'nature', 'office')",
      },
      per_page: {
        type: "number",
        description: "Number of results to return (default: 10, max: 80)",
        default: 10,
      },
      page: {
        type: "number",
        description: "Page number for pagination",
        default: 1,
      },
    },
    required: ["query"],
  },
};

const GET_PHOTO_TOOL: Tool = {
  name: "pexels_get_photo",
  description: "Get details for a specific photo by ID",
  inputSchema: {
    type: "object",
    properties: {
      id: {
        type: "number",
        description: "The ID of the photo",
      },
    },
    required: ["id"],
  },
};

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [SEARCH_PHOTOS_TOOL, SEARCH_VIDEOS_TOOL, GET_PHOTO_TOOL],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === "pexels_search_photos") {
      const parsedArgs = z
        .object({
          query: z.string(),
          per_page: z.number().optional().default(10),
          page: z.number().optional().default(1),
        })
        .parse(args);

      const response = await client.photos.search({
        query: parsedArgs.query,
        per_page: parsedArgs.per_page,
        page: parsedArgs.page,
      });

      if ('error' in response) {
         return {
            content: [{ type: "text", text: `Error: ${response.error}` }],
            isError: true,
         }
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response, null, 2),
          },
        ],
      };
    }

    if (name === "pexels_search_videos") {
      const parsedArgs = z
        .object({
          query: z.string(),
          per_page: z.number().optional().default(10),
          page: z.number().optional().default(1),
        })
        .parse(args);

      const response = await client.videos.search({
        query: parsedArgs.query,
        per_page: parsedArgs.per_page,
        page: parsedArgs.page,
      });

      if ('error' in response) {
        return {
           content: [{ type: "text", text: `Error: ${response.error}` }],
           isError: true,
        }
     }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response, null, 2),
          },
        ],
      };
    }

    if (name === "pexels_get_photo") {
      const parsedArgs = z
        .object({
          id: z.number(),
        })
        .parse(args);

      const response = await client.photos.show({ id: parsedArgs.id });
      
      if ('error' in response) {
        return {
           content: [{ type: "text", text: `Error: ${response.error}` }],
           isError: true,
        }
     }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response, null, 2),
          },
        ],
      };
    }

    return {
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
      isError: true,
    };
  } catch (error: any) {
    return {
      content: [
        {
          type: "text",
          text: `Error calling tool ${name}: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
