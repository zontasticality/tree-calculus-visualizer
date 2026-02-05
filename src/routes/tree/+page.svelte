<script lang="ts">
  // Tree Calculus Evaluator - Coming Soon
</script>

<main>
  <nav>
    <a href="/">&larr; Back</a>
  </nav>

  <div class="placeholder">
    <p>Coming soon...</p>
    <p class="hint">This will be an interactive evaluator for the tree calculus.</p>
  </div>
</main>

<style>
  :global(body) {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
    background-color: #e0e0e0;
    background-image:
      linear-gradient(45deg, #ccc 25%, transparent 25%),
      linear-gradient(-45deg, #ccc 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, #ccc 75%),
      linear-gradient(-45deg, transparent 75%, #ccc 75%);
    background-size: 20px 20px;
    background-position: 0 0, 0 10px, 10px -10px, -10px 0px;
    color: #222;
    min-height: 100vh;
  }

  main {
    max-width: 900px;
    margin: 0 auto;
    padding: 2rem;
  }

  nav {
    margin-bottom: 2rem;
  }

  nav a {
    color: #667eea;
    text-decoration: none;
    font-weight: 500;
  }

  nav a:hover {
    text-decoration: underline;
  }

  .placeholder {
    background: #fff;
    border: 1px dashed #bbb;
    border-radius: 8px;
    padding: 4rem 2rem;
    text-align: center;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  }

  .placeholder p {
    margin: 0;
    font-size: 1.5rem;
    color: #888;
  }

  .placeholder .hint {
    margin-top: 1rem;
    font-size: 1rem;
    color: #aaa;
  }
</style>
