import { AirCard } from './AirCard.jsx';
import { AquariumTile } from './AquariumTile.jsx';
import { ForecastCard } from './ForecastCard.jsx';
import { MarketTile } from './MarketTile.jsx';
import { NetworkCard } from './NetworkCard.jsx';
import { NewsTile } from './NewsTile.jsx';
import { ShoppingList } from './ShoppingList.jsx';
import { WasteTile } from './WasteTile.jsx';

export function HouseBoard({ household, forecast, calendar, invoke, canCall }) {
  return (
    <div className="h-full min-h-0 overflow-hidden grid grid-cols-2 grid-rows-[auto_minmax(0,1fr)_minmax(0,1fr)] gap-3">
      <ForecastCard forecast={forecast} className="col-span-2" />
      <AquariumTile aquarium={household?.aquarium} invoke={invoke} canCall={canCall} className="min-h-0" />
      <AirCard air={household?.air} className="min-h-0" />
      <WasteTile calendar={calendar} hints={household?.wasteHints} className="min-h-0" />
      <NetworkCard network={household?.network} className="min-h-0" />
    </div>
  );
}

export function CurrentBoard({ household, shopping, invoke, canCall }) {
  return (
    <div className="h-full min-h-0 overflow-hidden grid grid-cols-5 grid-rows-2 gap-3">
      <MarketTile market={household?.market} className="col-span-2 min-h-0" />
      <NewsTile items={household?.news} limit={8} className="col-span-3 row-span-2 min-h-0" />
      <ShoppingList shopping={shopping} invoke={invoke} canCall={canCall} className="col-span-2 min-h-0" />
    </div>
  );
}
