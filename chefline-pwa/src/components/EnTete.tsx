export default function EnTete({ droite }: { droite: string }) {
  return (
    <div className="bg-stone-900 px-6 py-5 flex items-center gap-3">
      <div className="w-2.5 h-2.5 rounded-full bg-orange-600 flex-shrink-0" />
      <span className="font-black text-white text-lg tracking-wide" style={{ fontFamily: 'Syne, sans-serif' }}>ChefLine</span>
      <span className="ml-auto text-xs text-stone-500">{droite}</span>
    </div>
  )
}
