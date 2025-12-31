/**
 * Jest Global Teardown
 * 
 * Cleanup operations that run once after all tests complete.
 * Handles database connections, file cleanup, and resource disposal.
 */

export default async function globalTeardown(): Promise<void> {
  // Force garbage collection if available
  if (global.gc) {
    global.gc();
  }

  // Close any open database connections
  try {
    // Add database cleanup here when needed
    // Example: await db.end();
  } catch (error) {
    console.error('Error during teardown:', error);
  }

  // Allow event loop to drain
  await new Promise<void>((resolve) => {
    setImmediate(resolve);
  });

  console.log('\n✅ Test teardown complete\n');
}