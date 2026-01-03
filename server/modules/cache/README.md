# Redis Caching System

Enterprise-grade distributed caching for YoBot Command Center using Redis.

## Features

- ✅ High-performance distributed caching with Redis
- ✅ Automatic TTL (Time-To-Live) expiration
- ✅ Tag-based cache invalidation
- ✅ Distributed locking for concurrent operations
- ✅ Rate limiting with Redis
- ✅ Pub/Sub messaging
- ✅ Cache statistics and monitoring
- ✅ Express middleware for automatic API caching

## Setup

### Environment Variables

Add to your `.env` file:

```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_password # Optional
REDIS_DB=0 # Optional, defaults to 0
```

### Installation

Redis dependencies are already installed via `ioredis` package.

## Usage

### Basic Cache Operations

```typescript
import { redisCache } from './modules/cache/redisCache';

// Set value with 1 hour TTL
await redisCache.set('user:123', { name: 'John' }, { ttl: 3600 });

// Get value
const user = await redisCache.get('user:123');

// Check if exists
const exists = await redisCache.exists('user:123');

// Delete value
await redisCache.del('user:123');

// Get or compute
const data = await redisCache.getOrSet(
  'expensive:query',
  async () => {
    // Compute expensive operation
    return await fetchFromDatabase();
  },
  { ttl: 600 } // Cache for 10 minutes
);
```

### Tag-Based Invalidation

```typescript
// Set with tags
await redisCache.set('client:123', clientData, {
  ttl: 3600,
  tags: ['clients', 'legal']
});

await redisCache.set('client:456', clientData2, {
  ttl: 3600,
  tags: ['clients', 'legal']
});

// Invalidate all entries with 'clients' tag
await redisCache.invalidateByTags(['clients']);
```

### Distributed Locking

```typescript
import { redisCache } from './modules/cache/redisCache';

// Execute with lock
const result = await redisCache.withLock(
  'process:invoice:123',
  async () => {
    // Critical section - only one process can execute this
    return await processInvoice(123);
  },
  {
    ttl: 30, // Lock expires after 30 seconds
    retryCount: 3,
    retryDelay: 100
  }
);

// Manual lock management
const lockId = 'unique-lock-id';
const acquired = await redisCache.acquireLock('resource', lockId, { ttl: 30 });

if (acquired) {
  try {
    // Do work
  } finally {
    await redisCache.releaseLock('resource', lockId);
  }
}
```

### Rate Limiting

```typescript
import { redisCache } from './modules/cache/redisCache';

const result = await redisCache.checkRateLimit('api:user:123', {
  maxRequests: 100,
  windowSeconds: 60 // 100 requests per minute
});

if (!result.allowed) {
  console.log(`Rate limit exceeded. Reset at: ${result.resetAt}`);
  console.log(`Remaining requests: ${result.remaining}`);
}
```

### Express Middleware

```typescript
import express from 'express';
import { cache, cacheWithTags, invalidate, rateLimit } from './middleware/cacheMiddleware';

const router = express.Router();

// Cache GET requests for 5 minutes
router.get('/api/clients',
  cache(300),
  async (req, res) => {
    const clients = await getClients();
    res.json({ success: true, data: clients });
  }
);

// Cache with tags for easy invalidation
router.get('/api/clients/:id',
  cacheWithTags(600, ['clients']),
  async (req, res) => {
    const client = await getClient(req.params.id);
    res.json({ success: true, data: client });
  }
);

// Invalidate cache after mutation
router.post('/api/clients',
  invalidate(['clients']),
  async (req, res) => {
    const client = await createClient(req.body);
    res.json({ success: true, data: client });
  }
);

// Rate limit API endpoint
router.post('/api/heavy-operation',
  rateLimit(10, 60), // 10 requests per minute
  async (req, res) => {
    // Heavy operation
  }
);
```

### Pub/Sub Messaging

```typescript
import { redisCache } from './modules/cache/redisCache';

// Subscribe to channel
await redisCache.subscribe('notifications', (message) => {
  console.log('Received notification:', message);
});

// Publish to channel
await redisCache.publish('notifications', {
  type: 'NEW_CLIENT',
  data: { clientId: '123' }
});

// Unsubscribe
await redisCache.unsubscribe('notifications');
```

### Pattern-Based Operations

```typescript
// Delete all user cache entries
await redisCache.delPattern('user:*');

// Get all keys matching pattern
const userKeys = await redisCache.keys('user:*');

// Flush entire namespace
await redisCache.flushNamespace('api');

// Flush all cache
await redisCache.flushAll();
```

### Statistics & Monitoring

```typescript
import { redisCache } from './modules/cache/redisCache';

// Get cache statistics
const stats = await redisCache.getStats();
console.log(`Hit rate: ${stats.hitRate * 100}%`);
console.log(`Total keys: ${stats.keys}`);
console.log(`Memory usage: ${stats.memory} bytes`);

// Reset statistics
redisCache.resetStats();

// Ping Redis
const isAlive = await redisCache.ping();
```

## Namespaces

Use namespaces to organize cache keys by module:

```typescript
// Legal module cache
await redisCache.set('client:123', data, {
  namespace: 'legal',
  ttl: 3600
});

// Field service cache
await redisCache.set('job:456', data, {
  namespace: 'field-service',
  ttl: 1800
});

// Flush specific namespace
await redisCache.flushNamespace('legal');
```

## Best Practices

1. **Use appropriate TTLs**: Don't cache forever, balance freshness with performance
2. **Tag your cache**: Use tags for easy invalidation of related entries
3. **Use namespaces**: Organize cache by module/feature for easier management
4. **Invalidate on mutations**: Always invalidate cache after data changes
5. **Monitor cache stats**: Track hit rates and adjust TTLs accordingly
6. **Handle cache failures**: Always have fallback logic if Redis is unavailable
7. **Use distributed locks**: For critical sections that should only run once

## Performance Tips

- Cache expensive database queries
- Cache API responses from third-party services
- Use rate limiting to protect your endpoints
- Implement cache warming for frequently accessed data
- Monitor memory usage and eviction rates

## Monitoring

Add cache monitoring endpoint:

```typescript
router.get('/api/cache/stats', async (req, res) => {
  const stats = await redisCache.getStats();
  res.json({ success: true, data: stats });
});
```

## Troubleshooting

### Cache Not Working

1. Check Redis connection: `await redisCache.ping()`
2. Verify environment variables
3. Check Redis server is running: `redis-cli ping`

### High Memory Usage

1. Review TTL values - are they too long?
2. Check for cache key leaks: `await redisCache.keys('*')`
3. Monitor eviction rates in stats

### Lock Contention

1. Reduce lock TTL if locks are held too long
2. Increase retry delay to reduce CPU usage
3. Consider using different resources for parallel operations

## Examples

See `server/middleware/cacheMiddleware.ts` for complete middleware implementation.

## License

Proprietary - YoBot Command Center
