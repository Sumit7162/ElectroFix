/// Search links, not product links: the shop shows its own current price and
/// whether it still sells the model.
export function buyLinks(brand: string, name: string) {
  const full = name.toLowerCase().startsWith(brand.toLowerCase()) ? name : `${brand} ${name}`
  const q = encodeURIComponent(full)
  return [
    { shop: 'Amazon', url: `https://www.amazon.in/s?k=${q}` },
    { shop: 'Flipkart', url: `https://www.flipkart.com/search?q=${q}` },
  ]
}
