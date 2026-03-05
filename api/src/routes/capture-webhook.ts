import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { webhooks } from '@/db/schema'
import { db } from '@/db'

export const captureWebhook: FastifyPluginAsyncZod = async (app) => {
  app.all(
    '/capture/*',
    {
      schema: {
        summary: 'Capture incoming webhook request',
        tags: ['External'],
        hide: true,
        response: {
          200: z.object({
            id: z.uuidv7(),
          }),
        },
      },
    },
    async (requests, reply) => {
      const method = requests.method
      const ip = requests.ip
      const contentType = requests.headers['content-type']
      const contentLength = requests.headers['content-length']
        ? Number(requests.headers['content-length'])
        : null

      let body: string | null = null

      if (requests.body) {
        body =
          typeof requests.body === 'string'
            ? requests.body
            : JSON.stringify(requests.body, null, 2)
      }

      const pathname = new URL(requests.url).pathname.replace('/capture', '')

      const headers = Object.fromEntries(
        Object.entries(requests.headers).map(({ keys, values }) => [
          keys,
          Array.isArray(values) ? values.join(', ') : values || '',
        ]),
      )

      const result = await db
        .insert(webhooks)
        .values({
          method,
          ip,
          contentType,
          contentLength,
          body,
          pathname,
          headers,
        })
        .returning()

      reply.send({
        id: result[0].id,
      })
    },
  )
}
