import { AirCard } from './AirCard.jsx';
import { AquariumTile } from './AquariumTile.jsx';
import { FahrtenbuchTile } from './FahrtenbuchTile.jsx';
import { ForecastCard } from './ForecastCard.jsx';
import { MarketTile } from './MarketTile.jsx';
import { NetworkCard } from './NetworkCard.jsx';
import { NewsTile } from './NewsTile.jsx';
import { ShoppingList } from './ShoppingList.jsx';
import { WasteTile } from './WasteTile.jsx';

const SCROLL = 'h-full min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y pr-1 flex flex-col gap-3 pb-1';

export function HouseBoard({ household, forecast, calendar, invoke, canCall, haUrl }) {
  return (
    <div className={SCROLL}>
      <ForecastCard forecast={forecast} />
      <FahrtenbuchTile vehicles={household?.vehicles} haUrl={haUrl} />
      <AquariumTile aquarium={household?.aquarium} invoke={invoke} canCall={canCall} />
      <AirCard air={household?.air} />
      <WasteTile calendar={calendar} hints={household?.wasteHints} />
      <NetworkCard network={household?.network} />
    </div>
  );
}

export function CurrentBoard({ household, shopping, invoke, canCall }) {
  return (
    <div className={SCROLL}>
      <MarketTile market={household?.market} />
      <NewsTile items={household?.news} />
      <ShoppingList shopping={shopping} invoke={invoke} canCall={canCall} />
    </div>
  );
}
