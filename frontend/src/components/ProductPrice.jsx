import { pricing, formatPrice, availabilityLabels, availabilityOf } from '../lib/products';
export function Availability({ product, compact = false }) {
  const status = availabilityOf(product);
  return <span className={`inline-block rounded-full ${compact ? "px-1.5 text-[10px] sm:px-3 sm:text-xs" : "px-3 text-xs"} py-1 font-bold ${status === 'out_of_stock' ? 'bg-danger/10 text-danger' : status === 'pre_order' ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'}`}>{availabilityLabels[status]}</span>;
}
export default function ProductPrice({ product, compact = false }) {
  const price = pricing(product);
  return <div className="space-y-1">
    {price.discounted && <p className={`${compact ? "text-[10px] sm:text-sm" : "text-sm"} text-muted`}><span className="sr-only">Original price: </span><del>{formatPrice(price.original)}</del></p>}
    <p className={`${compact ? "text-base sm:text-xl" : "text-xl"} font-extrabold break-words`}><span className="sr-only">{price.discounted ? 'Sale price: ' : 'Price: '}</span>{formatPrice(price.current)}</p>
    {price.discounted && <p className={`${compact ? "text-[10px] sm:text-sm" : "text-sm"} font-semibold text-success`}>Save {formatPrice(price.saving)} ({price.percent}%)</p>}
  </div>;
}
