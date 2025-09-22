import React, { useState, useEffect, useMemo, useCallback } from 'react';
import './main.css';

// --- SVGアイコンコンポーネント ---
const DownloadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 mr-2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></svg>
);
const UploadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 mr-2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" /></svg>
);
const PlusCircleIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 mr-2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
);
const CalendarIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-gray-300"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
);

// --- メインアプリケーションコンポーネント ---
export default function App() {
    // --- 状態管理 ---
    const [view, setView] = useState('dashboard'); // 'dashboard' or 'list'
    const [initialListFilters, setInitialListFilters] = useState(null);
    const [initialBalance, setInitialBalance] = useState(null);
    const [transactions, setTransactions] = useState([]);
    const [paymentMethods, setPaymentMethods] = useState(['現金', 'クレジットカードA', '銀行振込', '電子マネーB', 'その他']);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [alertMessage, setAlertMessage] = useState('');
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState(null);

    // --- ローカルストレージからのデータ読み込み ---
    useEffect(() => {
        try {
            const savedData = localStorage.getItem('personalFinanceData');
            if (savedData) {
                const { initialBalance, transactions, paymentMethods } = JSON.parse(savedData);
                setInitialBalance(initialBalance);
                setTransactions(transactions || []);
                if (paymentMethods) {
                    setPaymentMethods(paymentMethods);
                }
            }
        } catch (error) {
            console.error("データの読み込みに失敗しました:", error);
        }
    }, []);

    // --- データの変更をローカルストレージに保存 ---
    useEffect(() => {
        if (initialBalance === null) return;
        try {
            const dataToSave = { initialBalance, transactions, paymentMethods };
            localStorage.setItem('personalFinanceData', JSON.stringify(dataToSave));
        } catch (error) {
            console.error("データの保存に失敗しました:", error);
        }
    }, [initialBalance, transactions, paymentMethods]);

    // --- 計算ロジック (useMemoで最適化) ---
    const processedTransactions = useMemo(() => {
        return transactions
            .sort((a, b) => new Date(a.date) - new Date(b.date) || a.id.localeCompare(b.id)) // 日付が同じ場合はIDでソート
            .reduce((acc, tx) => {
                const prevBalance = acc.length > 0 ? acc[acc.length - 1].balanceAfter : (initialBalance || 0);
                const amount = tx.type === 'income' ? tx.amount : -tx.amount;
                const balanceAfter = prevBalance + amount;
                acc.push({ ...tx, balanceAfter });
                return acc;
            }, []);
    }, [transactions, initialBalance]);

    const currentBalance = useMemo(() => {
        const today = new Date();
        const pastOrTodayTransactions = processedTransactions.filter(tx => new Date(tx.date) <= today);
        if (pastOrTodayTransactions.length === 0) return initialBalance || 0;
        return pastOrTodayTransactions[pastOrTodayTransactions.length - 1].balanceAfter;
    }, [processedTransactions, initialBalance]);

    const monthlySummary = useMemo(() => {
        const today = new Date();
        const currentYear = today.getFullYear();
        const currentMonth = today.getMonth();

        const thisMonth = { income: 0, expense: 0 };
        const nextMonth = { income: 0, expense: 0 };

        processedTransactions.forEach(tx => {
            const txDate = new Date(tx.date);
            const txYear = txDate.getFullYear();
            const txMonth = txDate.getMonth();

            // 今月の集計
            if (txYear === currentYear && txMonth === currentMonth) {
                if (tx.type === 'income') thisMonth.income += tx.amount;
                else thisMonth.expense += tx.amount;
            }

            // 翌月の集計
            const nextMonthDate = new Date(currentYear, currentMonth + 1, 1);
            const nextMonthYear = nextMonthDate.getFullYear();
            const nextMonthMonth = nextMonthDate.getMonth();
            if (txYear === nextMonthYear && txMonth === nextMonthMonth) {
                if (tx.type === 'income') nextMonth.income += tx.amount;
                else nextMonth.expense += tx.amount;
            }
        });

        return { thisMonth, nextMonth };
    }, [processedTransactions]);

    const predictedNextMonthBalance = useMemo(() => {
        if(initialBalance === null) return 0;
        const lastTransaction = processedTransactions[processedTransactions.length - 1];
        return lastTransaction ? lastTransaction.balanceAfter : initialBalance;
    }, [processedTransactions, initialBalance]);


    // --- イベントハンドラ ---
    const handleNavigateToList = (filters = null) => {
        setInitialListFilters(filters);
        setView('list');
    };
    
    const handleSetInitialBalance = (e) => {
        e.preventDefault();
        const balance = parseFloat(e.target.elements.balance.value);
        if (!isNaN(balance)) {
            setInitialBalance(balance);
        }
    };
    
    const addTransaction = useCallback((tx) => {
        setTransactions(prev => [...prev, { ...tx, id: crypto.randomUUID() }]);
    }, []);

    const addMultipleTransactions = useCallback((txs) => {
        const newTxsWithIds = txs.map(tx => ({...tx, id: crypto.randomUUID()}));
        setTransactions(prev => [...prev, ...newTxsWithIds]);
    }, []);

    const handleOpenEditModal = (tx) => { setEditingTransaction(tx); setIsEditModalOpen(true); };
    
    const handleUpdateTransaction = (updatedTx) => {
        setTransactions(transactions.map(tx => tx.id === updatedTx.id ? updatedTx : tx));
        setIsEditModalOpen(false); setEditingTransaction(null); setAlertMessage("記録を更新しました。");
    };
    
    const handleDeleteTransaction = (txId) => {
        setTransactions(transactions.filter(tx => tx.id !== txId));
        setIsEditModalOpen(false); setEditingTransaction(null); setAlertMessage("記録を削除しました。");
    };
    
    const handleDataExport = () => {
        const data = JSON.stringify({ initialBalance, transactions, paymentMethods }, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `finance-data-${new Date().toISOString().split('T')[0]}.json`;
        a.click(); URL.revokeObjectURL(url);
    };

    const handleDataImport = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const importedData = JSON.parse(event.target.result);
                    setInitialBalance(importedData.initialBalance || 0);
                    setTransactions(importedData.transactions || []);
                    setPaymentMethods(importedData.paymentMethods || ['現金', 'クレジットカードA', '銀行振込', '電子マネーB', 'その他']);
                    setAlertMessage("データが正常にインポートされました。");
                } catch (error) {
                    setAlertMessage("ファイルの読み込みに失敗しました。有効なJSONファイルを選択してください。");
                }
            };
            reader.readAsText(file); e.target.value = null;
        }
    };

    // --- レンダリング ---
    if (initialBalance === null) {
        return <InitialBalanceSetup onSubmit={handleSetInitialBalance} onImport={handleDataImport} />;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const futureDashboardTransactions = processedTransactions
        .filter(tx => new Date(tx.date) >= today)
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 10);

    const pastDashboardTransactions = processedTransactions
        .filter(tx => new Date(tx.date) < today)
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 10);
    
    const yesterday = new Date(today.getTime() - 86400000).toISOString().split('T')[0];

    return (
        <div className="bg-gray-900 text-white min-h-screen font-sans p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
                <header className="mb-8 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-cyan-400">口座管理アプリ</h1>
                        <p className="text-gray-400">日々の収支を記録し、将来の残高を予測します。</p>
                    </div>
                    {view === 'dashboard' && <DataManagement onExport={handleDataExport} onImport={handleDataImport} />}
                </header>
                 <main>
                    {view === 'dashboard' ? (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                             <div className="lg:col-span-2 space-y-8">
                                <Dashboard
                                    currentBalance={currentBalance}
                                    predictedBalance={predictedNextMonthBalance}
                                    summary={monthlySummary}
                                />
                                <FutureTransactionList 
                                    transactions={futureDashboardTransactions} 
                                    onNavigate={() => handleNavigateToList({ startDate: today.toISOString().split('T')[0] })}
                                    onTransactionDoubleClick={handleOpenEditModal}
                                />
                                <TransactionList 
                                    transactions={pastDashboardTransactions} 
                                    onTransactionDoubleClick={handleOpenEditModal}
                                    onNavigate={() => handleNavigateToList({ endDate: yesterday })}
                                />
                            </div>
                            <div className="space-y-8">
                                <TransactionForm 
                                  onSubmit={addTransaction} 
                                  onBatchSubmit={addMultipleTransactions}
                                  paymentMethods={paymentMethods}
                                  onOpenModal={() => setIsPaymentModalOpen(true)}
                                  setAlertMessage={setAlertMessage}
                                />
                            </div>
                        </div>
                    ) : (
                        <TransactionListPage
                            allTransactions={processedTransactions}
                            paymentMethods={paymentMethods}
                            initialFilters={initialListFilters}
                            onBack={() => setView('dashboard')}
                            onEditTransaction={handleOpenEditModal}
                        />
                    )}
                </main>
            </div>
            <PaymentMethodModal isOpen={isPaymentModalOpen} onClose={() => setIsPaymentModalOpen(false)} paymentMethods={paymentMethods} setPaymentMethods={setPaymentMethods} setAlertMessage={setAlertMessage} />
            <AlertModal isOpen={!!alertMessage} onClose={() => setAlertMessage('')} message={alertMessage} />
            <EditTransactionModal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} transaction={editingTransaction} onUpdate={handleUpdateTransaction} onDelete={handleDeleteTransaction} paymentMethods={paymentMethods} />
        </div>
    );
}

// --- 子コンポーネント ---
const InitialBalanceSetup = ({ onSubmit, onImport }) => ( <div className="bg-gray-900 text-white min-h-screen flex items-center justify-center p-4"> <div className="bg-gray-800 p-8 rounded-lg shadow-xl w-full max-w-md"> <h2 className="text-2xl font-bold mb-6 text-cyan-400">ようこそ！</h2> <p className="text-gray-400 mb-6">現在の口座残高を入力するか、既存のデータを読み込んで開始します。</p> <form onSubmit={onSubmit} className="space-y-4"> <div> <label htmlFor="balance" className="block text-sm font-medium text-gray-300">現在の口座残高</label> <div className="mt-1 relative rounded-md shadow-sm"> <div className="pointer-events-none absolute inset-y-0 left-0 pl-3 flex items-center"> <span className="text-gray-500 sm:text-sm">¥</span> </div> <input type="number" name="balance" id="balance" required className="bg-gray-700 focus:ring-cyan-500 focus:border-cyan-500 block w-full pl-7 pr-12 sm:text-sm border-gray-600 rounded-md py-2" placeholder="100000" /> </div> </div> <button type="submit" className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-lg transition duration-300"> 手動で開始する </button> </form> <div className="my-6 flex items-center"> <div className="flex-grow border-t border-gray-600"></div> <span className="flex-shrink mx-4 text-gray-500">または</span> <div className="flex-grow border-t border-gray-600"></div> </div> <div> <label htmlFor="import-file-initial" className="w-full cursor-pointer flex items-center justify-center bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg transition duration-300"> <UploadIcon /> 口座管理JSONファイルの読み込み </label> <input type="file" id="import-file-initial" className="hidden" accept=".json" onChange={onImport} /> </div> </div> </div> );
const Dashboard = ({ currentBalance, predictedBalance, summary }) => ( <div className="bg-gray-800 p-6 rounded-lg shadow-lg"> <h2 className="text-xl font-semibold mb-4 text-gray-200">サマリー</h2> <div className="grid grid-cols-1 sm:grid-cols-2 gap-6"> <div className="bg-gray-700/50 p-4 rounded-lg"> <h3 className="text-sm font-medium text-gray-400">現在の口座残高</h3> <p className="text-3xl font-bold text-cyan-400 mt-1">{currentBalance.toLocaleString()}円</p> </div> <div className="bg-gray-700/50 p-4 rounded-lg"> <h3 className="text-sm font-medium text-gray-400">最終的な予測残高</h3> <p className="text-3xl font-bold text-gray-300 mt-1">{predictedBalance.toLocaleString()}円</p> </div> <div className="bg-gray-700/50 p-4 rounded-lg"> <h3 className="text-sm font-medium text-gray-400">今月の収入</h3> <p className="text-xl font-semibold text-green-400 mt-2">+{summary.thisMonth.income.toLocaleString()}円</p> </div> <div className="bg-gray-700/50 p-4 rounded-lg"> <h3 className="text-sm font-medium text-gray-400">今月の支出</h3> <p className="text-xl font-semibold text-red-400 mt-2">-{summary.thisMonth.expense.toLocaleString()}円</p> </div> <div className="bg-gray-700/50 p-4 rounded-lg"> <h3 className="text-sm font-medium text-gray-400">翌月の収入予定</h3> <p className="text-xl font-semibold text-green-500 mt-2">+{summary.nextMonth.income.toLocaleString()}円</p> </div> <div className="bg-gray-700/50 p-4 rounded-lg"> <h3 className="text-sm font-medium text-gray-400">翌月の支出予定</h3> <p className="text-xl font-semibold text-red-500 mt-2">-{summary.nextMonth.expense.toLocaleString()}円</p> </div> </div> </div> );

const TransactionList = ({ transactions, onTransactionDoubleClick, onNavigate }) => (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-200">直近の支払い記録 (10件)</h2>
            <button onClick={onNavigate} className="text-sm text-cyan-400 hover:underline">一覧を見る →</button>
        </div>
        <div className="flow-root">
            <ul role="list" className="-mb-8">
                {transactions.length > 0 ? transactions.map((tx, txIdx) => ( <li key={tx.id} onDoubleClick={() => onTransactionDoubleClick(tx)} className="cursor-pointer rounded-lg -m-2 p-2 hover:bg-gray-700/60 transition-colors duration-200"> <div className="relative pb-8"> {txIdx !== transactions.length - 1 ? ( <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-600" aria-hidden="true" /> ) : null} <div className="relative flex space-x-3 items-start"> <div> <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-gray-800 ${tx.type === 'income' ? 'bg-green-500' : 'bg-red-500'}`}> {tx.type === 'income' ? '↓' : '↑'} </span> </div> <div className="min-w-0 flex-1 pt-1.5"> <div className="flex justify-between items-center"> <p className="text-sm text-gray-400">{tx.date}</p> <p className={`text-lg font-bold ${tx.type === 'income' ? 'text-green-400' : 'text-red-400'}`}> {tx.type === 'income' ? '+' : '-'}{tx.amount.toLocaleString()}円 </p> </div> <p className="font-medium text-gray-200">{tx.description}</p> <p className="text-sm text-gray-500 mt-1"> 残高: {tx.balanceAfter.toLocaleString()}円 </p> </div> </div> </div> </li> )) : ( <p className="text-gray-400 text-center py-4">過去の取引記録はありません。</p> )}
            </ul>
        </div>
    </div>
);

const FutureTransactionList = ({ transactions, onNavigate, onTransactionDoubleClick }) => (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-200">今後の入出金予定 (10件)</h2>
            <button onClick={onNavigate} className="text-sm text-cyan-400 hover:underline">一覧を見る →</button>
        </div>
        <div className="flow-root">
            <ul role="list" className="-mb-8">
                {transactions.length > 0 ? transactions.map((tx, txIdx) => (
                    <li key={tx.id} onDoubleClick={() => onTransactionDoubleClick(tx)} className="cursor-pointer rounded-lg -m-2 p-2 hover:bg-gray-700/60 transition-colors duration-200">
                        <div className="relative pb-8">
                            {txIdx !== transactions.length - 1 ? ( <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-600" aria-hidden="true" /> ) : null}
                            <div className="relative flex space-x-3 items-start">
                                <div>
                                    <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-gray-800 bg-gray-600`}>
                                        <CalendarIcon />
                                    </span>
                                </div>
                                <div className="min-w-0 flex-1 pt-1.5">
                                    <div className="flex justify-between items-center">
                                        <p className="text-sm text-gray-400">{tx.date}</p>
                                        <p className={`text-lg font-bold ${tx.type === 'income' ? 'text-green-500' : 'text-red-500'}`}>
                                            {tx.type === 'income' ? '+' : '-'}{tx.amount.toLocaleString()}円
                                        </p>
                                    </div>
                                    <p className="font-medium text-gray-200">{tx.description}</p>
                                    <p className="text-sm text-gray-500 mt-1"> 予定残高: {tx.balanceAfter.toLocaleString()}円 </p>
                                </div>
                            </div>
                        </div>
                    </li>
                )) : ( <p className="text-gray-400 text-center py-4">今後の予定はありません。</p> )}
            </ul>
        </div>
    </div>
);


// --- 入出金一覧ページ ---
const TransactionListPage = ({ allTransactions, paymentMethods, initialFilters, onBack, onEditTransaction }) => {
    const [typeFilter, setTypeFilter] = useState('all');
    const [methodFilter, setMethodFilter] = useState('all');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    useEffect(() => {
        if (initialFilters) {
            setStartDate(initialFilters.startDate || '');
            setEndDate(initialFilters.endDate || '');
        }
    }, [initialFilters]);

    const filteredTransactions = useMemo(() => {
        return allTransactions
            .filter(tx => {
                if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
                if (methodFilter !== 'all' && tx.paymentMethod !== methodFilter) return false;
                if (startDate && new Date(tx.date) < new Date(startDate)) return false;
                if (endDate && new Date(tx.date) > new Date(endDate)) return false;
                return true;
            })
            .sort((a, b) => new Date(b.date) - new Date(a.date)); // 日付の降順で表示
    }, [allTransactions, typeFilter, methodFilter, startDate, endDate]);

    return (
        <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-200">入出金一覧</h2>
                <button onClick={onBack} className="text-sm text-cyan-400 hover:underline">← ダッシュボードに戻る</button>
            </div>
            {/* Filter Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 p-4 bg-gray-700/50 rounded-lg">
                <div>
                    <label className="block text-sm font-medium text-gray-300">種類</label>
                    <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base bg-gray-700 border-gray-600 focus:outline-none focus:ring-cyan-500 focus:border-cyan-500 sm:text-sm rounded-md">
                        <option value="all">すべて</option>
                        <option value="income">収入</option>
                        <option value="expense">支出</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-300">支払い方法</label>
                    <select value={methodFilter} onChange={e => setMethodFilter(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base bg-gray-700 border-gray-600 focus:outline-none focus:ring-cyan-500 focus:border-cyan-500 sm:text-sm rounded-md">
                        <option value="all">すべて</option>
                        {paymentMethods.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-300">開始日</label>
                    <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1 bg-gray-700 focus:ring-cyan-500 focus:border-cyan-500 block w-full shadow-sm sm:text-sm border-gray-600 rounded-md py-2 px-3"/>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-300">終了日</label>
                    <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="mt-1 bg-gray-700 focus:ring-cyan-500 focus:border-cyan-500 block w-full shadow-sm sm:text-sm border-gray-600 rounded-md py-2 px-3"/>
                </div>
            </div>
            {/* Transaction Table */}
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-700/50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">日付</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">内容</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">支払い方法</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase tracking-wider">入出金額</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase tracking-wider">口座残高(予定)</th>
                        </tr>
                    </thead>
                    <tbody className="bg-gray-800 divide-y divide-gray-700">
                        {filteredTransactions.length > 0 ? filteredTransactions.map(tx => (
                            <tr 
                                key={tx.id} 
                                className="hover:bg-gray-700/60 cursor-pointer"
                                onDoubleClick={() => onEditTransaction(tx)}
                            >
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">{tx.date}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-200">{tx.description}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">{tx.paymentMethod}</td>
                                <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-semibold ${tx.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                                    {tx.type === 'income' ? '+' : '-'}{tx.amount.toLocaleString()}円
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-300 font-mono">{tx.balanceAfter.toLocaleString()}円</td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan="5" className="text-center py-10 text-gray-500">対象の記録はありません。</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const PaymentMethodModal = ({ isOpen, onClose, paymentMethods, setPaymentMethods, setAlertMessage }) => { const [newMethod, setNewMethod] = useState(''); if (!isOpen) return null; const handleAddMethod = () => { if (newMethod && !paymentMethods.includes(newMethod)) { setPaymentMethods([...paymentMethods, newMethod]); setNewMethod(''); } }; const handleDeleteMethod = (methodToDelete) => { if (paymentMethods.length > 1) { setPaymentMethods(paymentMethods.filter(m => m !== methodToDelete)); } else { setAlertMessage('最後の支払い方法は削除できません。'); } }; return ( <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50"> <div className="bg-gray-800 p-8 rounded-lg shadow-xl w-full max-w-md"> <h2 className="text-2xl font-bold mb-6 text-cyan-400">支払い方法の管理</h2> <div className="space-y-2 mb-6 max-h-60 overflow-y-auto"> {paymentMethods.map((method) => ( <div key={method} className="flex justify-between items-center bg-gray-700 p-3 rounded-md"> <span className="text-gray-200">{method}</span> <button onClick={() => handleDeleteMethod(method)} className="text-red-400 hover:text-red-600 text-sm font-semibold"> 削除 </button> </div> ))} </div> <div className="flex space-x-2"> <input type="text" value={newMethod} onChange={(e) => setNewMethod(e.target.value)} placeholder="新しい支払い方法名" className="flex-grow bg-gray-700 focus:ring-cyan-500 focus:border-cyan-500 block w-full shadow-sm sm:text-sm border-gray-600 rounded-md py-2 px-3" /> <button onClick={handleAddMethod} className="bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-lg transition duration-300"> 追加 </button> </div> <button onClick={onClose} className="mt-6 w-full bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg transition duration-300"> 閉じる </button> </div> </div> ); };
const EditTransactionModal = ({ isOpen, onClose, transaction, onUpdate, onDelete, paymentMethods }) => { const [formData, setFormData] = useState(null); useEffect(() => { if (transaction) { const formattedDate = transaction.date ? new Date(transaction.date).toISOString().split('T')[0] : ''; setFormData({ ...transaction, date: formattedDate }); } }, [transaction]); if (!isOpen || !formData) return null; const handleChange = (e) => { const { name, value } = e.target; setFormData(prev => ({ ...prev, [name]: value })); }; const handleAmountChange = (e) => { setFormData(prev => ({ ...prev, amount: parseFloat(e.target.value) || 0 })); }
const handleSubmit = (e) => { e.preventDefault(); onUpdate(formData); }; const handleDelete = () => { onDelete(formData.id); }; return ( <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"> <div className="bg-gray-800 p-8 rounded-lg shadow-xl w-full max-w-md"> <h2 className="text-2xl font-bold mb-6 text-cyan-400">記録の編集・削除</h2> <form onSubmit={handleSubmit} className="space-y-4"> <fieldset> <div className="flex items-center space-x-4"> <div className="flex items-center"> <input id="edit-expense" name="type" type="radio" value="expense" checked={formData.type === 'expense'} onChange={handleChange} className="h-4 w-4 text-cyan-600 bg-gray-700 border-gray-600 focus:ring-cyan-500" /> <label htmlFor="edit-expense" className="ml-3 block text-sm font-medium text-gray-300">支出</label> </div> <div className="flex items-center"> <input id="edit-income" name="type" type="radio" value="income" checked={formData.type === 'income'} onChange={handleChange} className="h-4 w-4 text-cyan-600 bg-gray-700 border-gray-600 focus:ring-cyan-500" /> <label htmlFor="edit-income" className="ml-3 block text-sm font-medium text-gray-300">収入</label> </div> </div> </fieldset> <div> <label htmlFor="edit-date" className="block text-sm font-medium text-gray-300">日付</label> <input type="date" name="date" id="edit-date" value={formData.date} onChange={handleChange} required className="mt-1 bg-gray-700 focus:ring-cyan-500 focus:border-cyan-500 block w-full shadow-sm sm:text-sm border-gray-600 rounded-md py-2 px-3"/> </div> <div> <label htmlFor="edit-description" className="block text-sm font-medium text-gray-300">内容</label> <input type="text" name="description" id="edit-description" value={formData.description} onChange={handleChange} required className="mt-1 bg-gray-700 focus:ring-cyan-500 focus:border-cyan-500 block w-full shadow-sm sm:text-sm border-gray-600 rounded-md py-2 px-3"/> </div> <div> <label htmlFor="edit-amount" className="block text-sm font-medium text-gray-300">金額</label> <input type="number" name="amount" id="edit-amount" value={formData.amount} onChange={handleAmountChange} required className="mt-1 bg-gray-700 focus:ring-cyan-500 focus:border-cyan-500 block w-full shadow-sm sm:text-sm border-gray-600 rounded-md py-2 px-3"/> </div> <div> <label htmlFor="edit-paymentMethod" className="block text-sm font-medium text-gray-300">支払い方法</label> <select id="edit-paymentMethod" name="paymentMethod" value={formData.paymentMethod} onChange={handleChange} className="mt-1 block w-full pl-3 pr-10 py-2 text-base bg-gray-700 border-gray-600 focus:outline-none focus:ring-cyan-500 focus:border-cyan-500 sm:text-sm rounded-md"> {paymentMethods.map(method => <option key={method} value={method}>{method}</option>)} </select> </div> <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 pt-4"> <button type="submit" className="w-full flex justify-center items-center bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-lg transition duration-300"> 更新する </button> <button type="button" onClick={handleDelete} className="w-full flex justify-center items-center bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition duration-300"> 削除する </button> </div> <button type="button" onClick={onClose} className="mt-2 w-full bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg transition duration-300"> キャンセル </button> </form> </div> </div> ); };
const AlertModal = ({ isOpen, onClose, message }) => { if (!isOpen) return null; return ( <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50"> <div className="bg-gray-800 p-8 rounded-lg shadow-xl w-full max-w-sm text-center"> <p className="text-gray-200 mb-6">{message}</p> <button onClick={onClose} className="bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-lg transition duration-300 min-w-[100px]"> OK </button> </div> </div> ); };
const TransactionForm = ({ onSubmit, onBatchSubmit, paymentMethods, onOpenModal, setAlertMessage }) => { const [isRecurring, setIsRecurring] = useState(false); const [type, setType] = useState('expense'); const handleSubmit = (e) => { e.preventDefault(); const formData = new FormData(e.target); const data = Object.fromEntries(formData.entries()); if (isRecurring) { const newTransactions = []; const { description, amount, type, paymentMethod, startDate, endDate } = data; let cursorDate = new Date(startDate); const finalDate = new Date(endDate); while (cursorDate <= finalDate) { newTransactions.push({ date: cursorDate.toISOString().split('T')[0], description, amount: parseFloat(amount), type, paymentMethod, }); cursorDate.setMonth(cursorDate.getMonth() + 1); } onBatchSubmit(newTransactions); setAlertMessage(`${newTransactions.length}件の記録を一括で登録しました。`); } else { onSubmit({ date: data.date, description: data.description, amount: parseFloat(data.amount), type: data.type, paymentMethod: data.paymentMethod, }); } e.target.reset(); setType('expense'); setIsRecurring(false); }; return ( <div className="bg-gray-800 p-6 rounded-lg shadow-lg"> <h2 className="text-xl font-semibold mb-4 text-gray-200">収支の入力</h2> <form onSubmit={handleSubmit} className="space-y-4"> <fieldset> <div className="flex items-center space-x-4"> <div className="flex items-center"> <input id="expense" name="type" type="radio" value="expense" checked={type === 'expense'} onChange={(e) => setType(e.target.value)} className="h-4 w-4 text-cyan-600 bg-gray-700 border-gray-600 focus:ring-cyan-500" /> <label htmlFor="expense" className="ml-3 block text-sm font-medium text-gray-300">支出</label> </div> <div className="flex items-center"> <input id="income" name="type" type="radio" value="income" checked={type === 'income'} onChange={(e) => setType(e.target.value)} className="h-4 w-4 text-cyan-600 bg-gray-700 border-gray-600 focus:ring-cyan-500" /> <label htmlFor="income" className="ml-3 block text-sm font-medium text-gray-300">収入</label> </div> </div> </fieldset> <div> <label htmlFor="description" className="block text-sm font-medium text-gray-300">内容</label> <input type="text" name="description" id="description" required className="mt-1 bg-gray-700 focus:ring-cyan-500 focus:border-cyan-500 block w-full shadow-sm sm:text-sm border-gray-600 rounded-md py-2 px-3"/> </div> <div> <label htmlFor="amount" className="block text-sm font-medium text-gray-300">金額</label> <input type="number" name="amount" id="amount" required min="0" className="mt-1 bg-gray-700 focus:ring-cyan-500 focus:border-cyan-500 block w-full shadow-sm sm:text-sm border-gray-600 rounded-md py-2 px-3"/> </div> <div> <label htmlFor="paymentMethod" className="block text-sm font-medium text-gray-300">支払い方法</label> <select id="paymentMethod" name="paymentMethod" className="mt-1 block w-full pl-3 pr-10 py-2 text-base bg-gray-700 border-gray-600 focus:outline-none focus:ring-cyan-500 focus:border-cyan-500 sm:text-sm rounded-md"> {paymentMethods.map(method => <option key={method}>{method}</option>)} </select> <p className="text-sm text-cyan-400 hover:underline cursor-pointer mt-2" onClick={onOpenModal}> + 新しい支払い方法を追加 </p> </div> <div className="relative flex items-start"> <div className="flex items-center h-5"> <input id="recurring" name="recurring" type="checkbox" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} className="h-4 w-4 text-cyan-600 bg-gray-700 border-gray-600 rounded focus:ring-cyan-500"/> </div> <div className="ml-3 text-sm"> <label htmlFor="recurring" className="font-medium text-gray-300">期間を指定して一括登録</label> </div> </div> {isRecurring ? ( <div className="grid grid-cols-2 gap-4 p-4 bg-gray-700/50 rounded-lg"> <div> <label htmlFor="startDate" className="block text-sm font-medium text-gray-300">開始日</label> <input type="date" name="startDate" id="startDate" required className="mt-1 bg-gray-700 focus:ring-cyan-500 focus:border-cyan-500 block w-full shadow-sm sm:text-sm border-gray-600 rounded-md py-2 px-3"/> </div> <div> <label htmlFor="endDate" className="block text-sm font-medium text-gray-300">終了日</label> <input type="date" name="endDate" id="endDate" required className="mt-1 bg-gray-700 focus:ring-cyan-500 focus:border-cyan-500 block w-full shadow-sm sm:text-sm border-gray-600 rounded-md py-2 px-3"/> </div> </div> ) : ( <div> <label htmlFor="date" className="block text-sm font-medium text-gray-300">日付</label> <input type="date" name="date" id="date" defaultValue={new Date().toISOString().split('T')[0]} required className="mt-1 bg-gray-700 focus:ring-cyan-500 focus:border-cyan-500 block w-full shadow-sm sm:text-sm border-gray-600 rounded-md py-2 px-3"/> </div> )} <button type="submit" className="w-full flex justify-center items-center bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-lg transition duration-300"> <PlusCircleIcon /> 登録する </button> </form> </div> ); };
const DataManagement = ({ onExport, onImport }) => ( <div className="flex items-center space-x-2"> <button onClick={onExport} className="flex items-center justify-center bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition duration-300"> <DownloadIcon /> エクスポート </button> <div> <label htmlFor="import-file" className="cursor-pointer flex items-center justify-center bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition duration-300"> <UploadIcon /> インポート </label> <input type="file" id="import-file" className="hidden" accept=".json" onChange={onImport} /> </div> </div> );

