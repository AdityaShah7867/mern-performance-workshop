import { Post, User } from './db.js'

export const INDEX_SPEC = { category: 1, createdAt: -1 }
export const INDEX_NAME = 'category_1_createdAt_-1'

const latest = () => Post.find({ category: 'tech' }).sort({ createdAt: -1 }).limit(20).lean()

export const scenarios = [
  {
    id: 'index',
    title: '1. Missing index',
    why: 'Same query, same code. Only the index changes. Without it MongoDB reads every document to find 20.',
    variants: [
      {
        id: 'run',
        label: 'Latest 20 tech posts',
        code: `Post.find({ category: 'tech' })
  .sort({ createdAt: -1 })
  .limit(20)`,
        run: () => latest(),
        explain: () => latest().explain('executionStats'),
      },
    ],
  },
  {
    id: 'pagination',
    title: '2. No pagination',
    why: 'The page shows 20 posts. The slow version sends every post in the category.',
    variants: [
      {
        id: 'slow',
        label: 'Slow: return everything',
        code: `Post.find({ category: 'tech' })
  .sort({ createdAt: -1 })`,
        run: () => Post.find({ category: 'tech' }).sort({ createdAt: -1 }).lean(),
      },
      {
        id: 'fast',
        label: 'Fast: one page',
        code: `Post.find({ category: 'tech' })
  .sort({ createdAt: -1 })
  .skip((page - 1) * 20)
  .limit(20)`,
        run: () => latest(),
      },
    ],
  },
  {
    id: 'overfetch',
    title: '3. Over-fetching',
    why: 'A list view needs the title and likes. The slow version loads the full body and builds 2,000 Mongoose documents.',
    variants: [
      {
        id: 'slow',
        label: 'Slow: full documents',
        code: `Post.find({ category: 'tech' })
  .limit(2000)`,
        run: async () => (await Post.find({ category: 'tech' }).limit(2000)).map((d) => d.toObject()),
      },
      {
        id: 'fast',
        label: 'Fast: only needed fields',
        code: `Post.find({ category: 'tech' })
  .limit(2000)
  .select('title likes createdAt')
  .lean()`,
        run: () => Post.find({ category: 'tech' }).limit(2000).select('title likes createdAt').lean(),
      },
    ],
  },
  {
    id: 'nplus1',
    title: '4. N+1 queries',
    why: '200 posts, each needs its author. The slow version asks the database 201 times.',
    variants: [
      {
        id: 'slow',
        label: 'Slow: one query per post',
        code: `const posts = await Post.find().limit(200)
for (const post of posts) {
  post.author = await User.findById(post.author)
}`,
        run: async () => {
          const posts = await Post.find().limit(200).select('title author').lean()
          for (const post of posts) {
            post.author = await User.findById(post.author).lean()
          }
          return posts
        },
      },
      {
        id: 'fast',
        label: 'Fast: two queries total',
        code: `const posts = await Post.find().limit(200)
  .populate('author')`,
        run: () => Post.find().limit(200).select('title author').populate('author').lean(),
      },
    ],
  },
]
