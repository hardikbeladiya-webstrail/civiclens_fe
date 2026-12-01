import { useEffect, useState } from 'react';
import { Search, Layers, Filter } from '../components/Icon';
import api from '../api';
import MapView from '../components/MapView';
import IssueCard from '../components/IssueCard';
import { IssueCardSkeletonGrid, Skeleton } from '../components/Skeleton';

const CORPORATIONS = ['All', 'Central', 'East', 'West', 'North', 'South'];

export default function MapPage() {
  const [issues, setIssues] = useState([]);
  const [wards, setWards] = useState([]);
  const [selectedCorp, setSelectedCorp] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWard, setSelectedWard] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [mapCenter, setMapCenter] = useState([12.9716, 77.5946]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get('/issues').then((res) => res.data.issues || []),
      api.get('/wards').then((res) => res.data.wards || []),
    ])
      .then(([issueList, wardList]) => {
        if (cancelled) return;
        setIssues(issueList);
        setWards(wardList);
      })
      .catch(() => {
        if (!cancelled) {
          setIssues([]);
          setWards([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = [pos.coords.latitude, pos.coords.longitude];
          setUserLocation(loc);
          setMapCenter(loc);
        },
        () => {
          setUserLocation([12.9716, 77.5946]);
          setMapCenter([12.9716, 77.5946]);
        }
      );
    } else {
      setUserLocation([12.9716, 77.5946]);
      setMapCenter([12.9716, 77.5946]);
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const openIssues = issues.filter((i) =>
    ['Open', 'In Progress', 'Escalated'].includes(i.status)
  );

  const filteredWards = wards.filter((w) => {
    const matchesCorp =
      selectedCorp === 'All' ||
      w.corpShort === selectedCorp ||
      w.corporation === selectedCorp ||
      (w.corporation || '').includes(selectedCorp);
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q ||
      String(w.number).includes(q) ||
      (w.name || '').toLowerCase().includes(q) ||
      (w.nameKn || '').includes(q) ||
      (w.assembly || '').toLowerCase().includes(q);
    return matchesCorp && matchesQuery;
  });

  function handleSelectWard(w) {
    setSelectedWard(w);
    if (w.center?.coordinates) {
      setMapCenter([w.center.coordinates[1], w.center.coordinates[0]]);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-sky px-2.5 py-0.5 text-xs font-bold text-civic">
              <Layers size={12} /> City wards map
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-ink">Bengaluru City Grievance Map</h1>
          <p className="mt-0.5 text-sm text-muted">
            Explore open municipal issues across CivicLens wards.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow-xs">
            {loading ? <Skeleton className="inline-block h-4 w-16 align-middle" /> : <><strong>{wards?.length ?? '—'}</strong> Wards</>}
          </span>
          <span className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-semibold text-civic shadow-xs">
            {loading ? <Skeleton className="inline-block h-4 w-20 align-middle" /> : <><strong>{openIssues.length}</strong> Active Issues</>}
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-white p-4 shadow-soft space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-muted mr-1 flex items-center gap-1">
              <Filter size={12} /> Zone:
            </span>
            {CORPORATIONS.map((corp) => {
              const active = selectedCorp === corp;
              return (
                <button
                  key={corp}
                  type="button"
                  onClick={() => setSelectedCorp(corp)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${active
                      ? 'bg-civic text-white shadow-xs'
                      : 'border border-mist text-muted hover:bg-canvas hover:text-ink'
                    }`}
                >
                  {corp}
                </button>
              );
            })}
          </div>

          <div className="relative min-w-[220px] max-w-xs flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              className="cl-input !py-1.5 !pl-8 !text-xs"
              placeholder="Search ward name, number, or assembly..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {selectedWard && (
          <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2 text-xs">
            <div>
              <span className="font-bold text-amber-900">
                Ward {selectedWard.wardCode || selectedWard.number}: {selectedWard.name}{' '}
                {selectedWard.nameKn && `(${selectedWard.nameKn})`}
              </span>
              <span className="text-amber-800 ml-2">
                {selectedWard.assembly} · {selectedWard.corpShort || selectedWard.corporation} · Officer:{' '}
                {selectedWard.officerName}
              </span>
            </div>
            <button
              onClick={() => setSelectedWard(null)}
              className="text-amber-800 hover:text-amber-950 font-bold underline ml-2"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <Skeleton className="h-[560px] w-full rounded-2xl" />
      ) : (
        <MapView
          issues={openIssues}
          center={mapCenter}
          userLocation={userLocation}
          height="560px"
          selectedWardNumber={selectedWard?.number}
        />
      )}

      {!loading && searchQuery && filteredWards.length > 0 && (
        <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
          <div className="text-xs font-bold uppercase tracking-wider text-muted mb-2">
            Matching Wards ({filteredWards.length}) - Tap to View on Map
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
            {filteredWards.slice(0, 40).map((w) => (
              <button
                key={w.number}
                type="button"
                onClick={() => handleSelectWard(w)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${selectedWard?.number === w.number
                    ? 'bg-amber-500 text-white font-bold'
                    : 'border border-mist bg-canvas text-ink hover:border-civic/40 hover:bg-sky/30'
                  }`}
              >
                {w.corpShort ? `${w.corpShort} ` : ''}Ward {w.wardCode || w.number} · {w.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Recent Reports Near You</h2>
        {loading ? (
          <IssueCardSkeletonGrid count={3} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {openIssues.slice(0, 6).map((issue) => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
