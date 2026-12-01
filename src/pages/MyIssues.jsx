import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import IssueCard from '../components/IssueCard';
import { IssueCardSkeletonGrid } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';

export default function MyIssues() {
    const { user } = useAuth();
    const [issues, setIssues] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;
        api
            .get('/issues/mine')
            .then((res) => setIssues(res.data.issues))
            .finally(() => setLoading(false));
    }, [user]);

    if (!user) {
        return (
            <div className="cl-panel p-8 text-center">
                <p className="text-muted">Sign in to see your reported issues.</p>
                <Link to="/login" className="mt-3 inline-block font-semibold text-civic hover:underline">
                    Sign in
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div>
                <p className="cl-kicker">Your filings</p>
                <h1 className="text-2xl font-bold tracking-tight text-ink">My tickets</h1>
            </div>
            {loading ? (
                <IssueCardSkeletonGrid count={3} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" />
            ) : issues.length === 0 ? (
                <div className="cl-panel border-dashed p-10 text-center">
                    <p className="text-muted">You have not reported any issues yet.</p>
                    <Link to="/report" className="mt-3 inline-block font-semibold text-civic hover:underline">
                        Report your first issue
                    </Link>
                </div>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {issues.map((issue) => (
                        <IssueCard key={issue.id} issue={issue} />
                    ))}
                </div>
            )}
        </div>
    );
}
