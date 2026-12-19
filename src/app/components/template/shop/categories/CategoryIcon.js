import {
  PaintbrushVertical, Paintbrush, Palette, Pipette, Droplets, LampDesk, PlugZap,
  Drill, Gem, Scissors, Sparkles, Flower2, Layers, Brush, WandSparkles, Package,
  Hand, SprayCan, FlaskConical, PaintBucket, SwatchBook, Feather, HeartPlus,
  Ruler, Sun, Shell, ShoppingBag, House, Store, BookOpen, Phone, Info, Boxes,
} from "lucide-react";

const navigation = {
  "/": House, "/products": Store, "/articles": BookOpen,
  "/contact-us": Phone, "/about-us": Info, "/products/category/basket": Boxes,
};
const categories = [
  [/سر\s*سوهان|drillbit/, Drill],
  [/برقی|electric|دستگاه/, PlugZap],
  [/لامپ|یو وی|uv|led/, LampDesk],
  [/پرایمر|ضد قارچ|primer/, Pipette],
  [/لاک|gelpolish|polish/, PaintbrushVertical],
  [/طراحی|design|دیزاین/, Palette],
  [/مانیکور|پدیکور|manicure/, Scissors],
  [/قلم|brush/, Paintbrush],
  [/ژل کاشت/, PaintBucket],
  [/کاشت|extension|پودر/, Layers],
  [/تاپ|بیس|ژل|لیکوئید/, FlaskConical],
  [/اکسسوری|نگین|accessory/, Gem],
  [/سوهان|بافر/, Ruler],
  [/پوست|skin/, Sun],
  [/مراقبت مو|موی|مو$|hair/, Brush],
  [/عطر|ادکلن|اسپری|fragrance/, SprayCan],
  [/آرایش|makeup/, WandSparkles],
  [/بهداشت|bath/, HeartPlus],
  [/ناخن|nails/, Hand],
  [/ضد عفونی|پاک کننده|روغن/, Droplets],
  [/ابزار|لوازم/, ShoppingBag],
];
const other = [Sparkles, Flower2, Package, PaintBucket, SwatchBook, Feather, Shell];

export default function CategoryIcon({ name = "", path, className = "" }) {
  const title = String(name).toLowerCase().replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[‌_-]/g, " ");
  const hash = Array.from(title).reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 0);
  const Icon = navigation[path] || categories.find(([pattern]) => pattern.test(title))?.[1] || other[hash % other.length];
  return <Icon className={className} aria-hidden="true" strokeWidth={1.45} />;
}
