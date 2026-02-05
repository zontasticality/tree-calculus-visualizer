<script lang="ts">
  const visualizations = [
    {
      title: 'Tree Calculus Evaluator',
      description: 'Explore the tree calculus - a minimal model of computation based on binary trees.',
      href: '/tree',
      icon: '🌳'
    },
    {
      title: 'Transformation Graph',
      description: 'Node-based editor for logic transformations. Explore Curry-Howard correspondence.',
      href: '/graph',
      icon: '◎'
    }
  ];
</script>

<main>
  <div class="gallery">
    {#each visualizations as viz}
      <a href={viz.href} class="card">
        <div class="icon">{viz.icon}</div>
        <h2>{viz.title}</h2>
        <p>{viz.description}</p>
      </a>
    {/each}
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
    max-width: 1200px;
    margin: 0 auto;
    padding: 2rem;
  }

  .gallery {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1.5rem;
  }

  .card {
    background: #fff;
    border: 1px solid #bbb;
    border-radius: 12px;
    padding: 2rem;
    text-decoration: none;
    color: inherit;
    transition: all 0.2s ease;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  }

  .card:hover {
    border-color: #667eea;
    transform: translateY(-4px);
    box-shadow: 0 8px 30px rgba(102, 126, 234, 0.25);
  }

  .icon {
    font-size: 3rem;
    margin-bottom: 1rem;
  }

  .card h2 {
    margin: 0 0 0.75rem 0;
    font-size: 1.4rem;
    color: #222;
  }

  .card p {
    margin: 0;
    color: #666;
    line-height: 1.5;
  }
</style>
