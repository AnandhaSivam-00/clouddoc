import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

type FilterState = Record<string, any>;

interface UseAccessFiltersOptions<T extends FilterState> {
    initialState: T;
    onFetch: (state: T) => void;
    orgId?: string | null;
    searchDebounceMs?: number;
}

interface UseAccessFiltersReturn<T extends FilterState> {
    filterState: T;
    updateFilter: (partial: Partial<T>) => void;
}

interface UrlParamConfig<T> {
    keyMap: Partial<Record<keyof T, string>>;
    defaults: Partial<T>;
    arrayKeys?: Array<keyof T>;
}

interface UseAccessFiltersOptions<T extends FilterState> {
    initialState: T;
    onFetch: (state: T) => void;
    orgId?: string | null;
    searchDebounceMs?: number;
    urlSync?: UrlParamConfig<T>;
}

export function useAccessFilters<T extends FilterState>({
    initialState,
    onFetch,
    orgId,
    searchDebounceMs = 400,
    urlSync
}: UseAccessFiltersOptions<T>): UseAccessFiltersReturn<T> {
    const [filterState, setFilterState] = useState<T>(() => {
        // Merge orgId into initial state right at initialization
        // so the first render already has the correct org
        return orgId
            ? { ...initialState, currentOrg: orgId }
            : initialState;
    });

    const ownNavigateRef = useRef(false);
    const filterStateRef = useRef(filterState);

    const onFetchRef = useRef(onFetch);
    const isMountedRef = useRef(false);

    const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const prevOrgIdRef = useRef(orgId);

    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        filterStateRef.current = filterState;
    }, [filterState]);

    useEffect(() => {
        onFetchRef.current = onFetch;
    }, [onFetch]);


    const invokeFetch = useCallback((state: T) => {
        onFetchRef.current(state);
    }, []);

    // url to state effect
    useEffect(() => {
        if(!urlSync) return;

        if(ownNavigateRef.current) {
            ownNavigateRef.current = false;
            return;
        }

        if(searchParams.toString() === '') {
            const params = new URLSearchParams();
            for(const [stateKey, urlKey] of Object.entries(urlSync.keyMap) as [keyof T, string][]) {
                const val = (filterStateRef.current as any)[stateKey];
                if(urlSync.arrayKeys?.includes(stateKey)) {
                    if (Array.isArray(val) && val.length > 0) {
                        (val as string[]).forEach(v => params.append(urlKey, v));
                    }
                } 
                else if(val !== null && val !== undefined) {
                    params.set(urlKey, String(val));
                }
            }
            ownNavigateRef.current = true;
            navigate!(`${location!.pathname}?${params.toString()}`, { replace: true });
            invokeFetch(filterStateRef.current);
            return;
        }

        const fromURL = { ...filterStateRef.current };

        for(const [stateKey, urlKey] of Object.entries(urlSync.keyMap) as [keyof T, string][]) {
            if(urlSync.arrayKeys?.includes(stateKey)) {
                const vals = searchParams.getAll(urlKey);
                (fromURL as any)[stateKey] = vals.length > 0 ? vals : ((urlSync.defaults as any)[stateKey] ?? []);
            } 
            else {
                const val = searchParams.get(urlKey);
                (fromURL as any)[stateKey] = val ?? (urlSync.defaults as any)[stateKey];
            }
        }

        setFilterState(fromURL);
        invokeFetch(fromURL);
    }, [searchParams]);

    // state to url effect
    useEffect(() => {
        if(!urlSync) return;

        const params = new URLSearchParams();

        for(const [stateKey, urlKey] of Object.entries(urlSync.keyMap) as [keyof T, string][]) {
            const val = filterStateRef.current[stateKey];
            const def = (urlSync.defaults as any)[stateKey];

            if(urlSync.arrayKeys?.includes(stateKey)) {
                if (Array.isArray(val) && val.length > 0) {
                    (val as string[]).forEach(v => params.append(urlKey, v));
                }
            } 
            else if(val !== null && val !== undefined && val !== def) {
                params.set(urlKey, String(val));
            }
        }

        // Mark that WE are writing this URL so url-to-state skips it.
        ownNavigateRef.current = true;
        navigate!(`${location!.pathname}?${params.toString()}`, { replace: true });
    }, [filterState]);

    // Trigger fetch on mount
    useEffect(() => {
        const initialWithOrg = orgId
            ? { ...initialState, currentOrg: orgId }
            : initialState;

        // Sync state (in case useState initializer and this diverge)
        setFilterState(initialWithOrg as T);

        if(!urlSync) {
            invokeFetch(initialWithOrg as T);
        }
        isMountedRef.current = true;

        return () => {
            if(searchTimerRef.current) clearTimeout(searchTimerRef.current);
        };
    }, []); // Intentionally empty - mount only

    // Org changes re-fetch immediately and reset to page 1
    useEffect(() => {
        if(!isMountedRef.current) return; // skip - mount effect handles first run
        if(orgId === prevOrgIdRef.current) return;

        prevOrgIdRef.current = orgId;
        const next = { ...filterStateRef.current, currentOrg: orgId, currentPage: 1 } as T;
        setFilterState(next);
        invokeFetch(next);
    }, [orgId, invokeFetch]);

    const updateFilter = useCallback((partial: Partial<T>) => {
        const next = { ...filterStateRef.current, ...partial } as T;

        const isSearchOnly = 'searchTerm' in partial && Object.keys(partial).length === 1;

        if(isSearchOnly) {
            if(searchTimerRef.current) clearTimeout(searchTimerRef.current);
            const nextWithPage = { ...next, currentPage: 1 } as T;
            setFilterState(nextWithPage);
            searchTimerRef.current = setTimeout(() => invokeFetch(nextWithPage), searchDebounceMs);
        } 
        else {
            if(searchTimerRef.current) clearTimeout(searchTimerRef.current);
            setFilterState(next);
            invokeFetch(next);
        }
    }, [invokeFetch, searchDebounceMs]);

    return { filterState, updateFilter };
}