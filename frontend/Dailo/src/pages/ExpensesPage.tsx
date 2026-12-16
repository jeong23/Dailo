import React, { useState, useEffect } from 'react';
import { DailyExpense, Category, BudgetType } from '../types';
import api, { getStoredMemberId } from '../api/axios';
import { formatNumber, parseNumber, getCurrentSettleMonth, getSettleMonthForDate, todayYmd } from '../utils/format';
import { CashAccountSelect, ExpenseAccountField, SavingsBadge, SavingsSelect, SavingsOption, useExpenseLinks } from '../components/ExpenseLinkFields';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { Toast, useToast } from '../components/Toast';
import { useConfirm } from '../components/ConfirmDialog';

interface Income {
  id: number;
  amount: number;
  incomeDate: string;
  settleMonth: string;
  source: string;
  memo: string;
  cashAccountId?: number | null;
}

// 예산구분(BudgetType) 고정 3종 — '생활비'/'비상금'은 DashboardService의 sumLivingExpense/sumEmergencyExpense
// 쿼리가 이 문자열 그대로를 필터링하므로 구조적으로 고정되어 있고(EmergencyPage 스코프, 이번 작업에서 변경 안 함),
// '투자'도 대시보드 카드 실적/투자 카드가 참조하는 고정 구분이라 함께 유지한다.
// ISA/연금저축/자유재량 같은 옛 고정 5슬롯 라벨은 더 이상 하드코딩하지 않음 — 실제 목록은 fetchExpenses에서
// 이 3종 + 이번 달 MonthlyBudget.allocationItems 라벨(사용자가 직접 지은 이름)을 합쳐 동적으로 구성한다.
const BASE_BUDGET_TYPES = ['생활비', '비상금', '투자'];

export const ExpensesPage = () => {
  const { toast, show } = useToast();
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState<'expense' | 'income'>('expense');
  const [selectedMonth, setSelectedMonth] = useState(getCurrentSettleMonth());
  const [monthOptions, setMonthOptions] = useState<string[]>([]);
  const [budgetMap, setBudgetMap] = useState<Record<string, number>>({});
  // 예산구분 select 옵션: 고정 3개 + 이번 달 활성 allocationItems 라벨 (중복 제거)
  const [budgetTypeOptions, setBudgetTypeOptions] = useState<string[]>(BASE_BUDGET_TYPES);

  useEffect(() => {
    api.get('/monthly-budgets/mine')
      .then(res => {
        const budgets: any[] = res.data.data || [];
        const months: string[] = budgets.map((b: any) => b.settleMonth);
        const map: Record<string, number> = {};
        budgets.forEach((b: any) => { map[b.settleMonth] = b.id; });
        setBudgetMap(map);
        setMonthOptions(months);
        if (months.length > 0 && !months.includes(selectedMonth)) {
          setSelectedMonth(months[0]);
        }
      })
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 지출 상태
  const [expenses, setExpenses] = useState<DailyExpense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [monthlyBudgetId, setMonthlyBudgetId] = useState<number>(0);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<DailyExpense | null>(null);
  const [itemName, setItemName] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(todayYmd());
  const [paymentMethod, setPaymentMethod] = useState('카드');
  const [budgetType, setBudgetType] = useState<BudgetType>('생활비');
  const [categoryId, setCategoryId] = useState<number>(0);
  const [expenseMemo, setExpenseMemo] = useState('');

  // 필터 · 정렬 상태
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState<number | null>(null);
  const [filterBudgetType, setFilterBudgetType] = useState<BudgetType | null>(null);
  const [sortKey, setSortKey] = useState<'expenseDate' | 'itemName' | 'categoryName' | 'amount' | 'paymentMethod' | 'budgetType' | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // 수입 상태
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [incomeSearchQuery, setIncomeSearchQuery] = useState('');
  const [incomeSortKey, setIncomeSortKey] = useState<'incomeDate' | 'source' | 'amount' | null>(null);
  const [incomeSortDir, setIncomeSortDir] = useState<'asc' | 'desc'>('desc');
  const [isIncomeModalOpen, setIsIncomeModalOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);
  const [incomeAmount, setIncomeAmount] = useState('');
  const [incomeDate, setIncomeDate] = useState(todayYmd());
  const [source, setSource] = useState('');
  const [incomeMemo, setIncomeMemo] = useState('');
  // 현금 계좌 — 지출·수입이 어느 통장 잔액에 반영될지 ('' = 기본 계좌). 계좌가 없으면 select 숨김
  const { cashAccounts, savingsList } = useExpenseLinks();
  const [expenseAccountId, setExpenseAccountId] = useState('');
  const [incomeAccountId, setIncomeAccountId] = useState('');
  // 적금·청약 납입 기록 — 고르면 그 달 납입이 확인되고, 현금 잔액에선 자동 납입 대신 이 지출이 빠짐
  const [expenseSavingsId, setExpenseSavingsId] = useState('');
  useEscapeKey(isExpenseModalOpen, () => setIsExpenseModalOpen(false));
  useEscapeKey(isIncomeModalOpen, () => setIsIncomeModalOpen(false));

  const fetchExpenses = async () => {
    try {
      const [expenseRes, categoryRes, budgetRes] = await Promise.allSettled([
        api.get(`/daily-expenses/month/${selectedMonth}`),
        api.get('/categories'),
        api.get(`/monthly-budgets/mine/month/${selectedMonth}`)
      ]);
      if (expenseRes.status === 'fulfilled') setExpenses(expenseRes.value.data.data || []);
      if (categoryRes.status === 'fulfilled') {
        const cats = categoryRes.value.data.data || [];
        setCategories(cats);
        if (cats.length > 0) setCategoryId(cats[0].id);
      }
      const fixedLabels = BASE_BUDGET_TYPES;
      if (budgetRes.status === 'fulfilled' && budgetRes.value.data.data?.id) {
        const budget = budgetRes.value.data.data;
        setMonthlyBudgetId(budget.id);
        const extraLabels: string[] = (budget.allocationItems || [])
          .map((item: any) => (item.label || '').trim())
          .filter((label: string) => label !== '');
        const merged = [...fixedLabels, ...extraLabels].filter(
          (label, idx, arr) => label !== '' && arr.indexOf(label) === idx
        );
        setBudgetTypeOptions(merged);
      } else {
        setBudgetTypeOptions(fixedLabels.filter((label, idx, arr) => arr.indexOf(label) === idx));
      }
    } catch (error) {
      console.error('지출 데이터 로드 실패:', error);
    }
  };

  const fetchIncomes = async () => {
    try {
      const res = await api.get(`/incomes/month/${selectedMonth}`);
      setIncomes(res.data.data || []);
    } catch (error) {
      console.error('수입 데이터 로드 실패:', error);
    }
  };

  useEffect(() => {
  }, []);

  useEffect(() => {
    fetchExpenses();
    fetchIncomes();
    setSearchQuery('');
    setFilterCategoryId(null);
    setFilterBudgetType(null);
    setSortKey(null);
    setSortDir('desc');
    setIncomeSearchQuery('');
    setIncomeSortKey(null);
    setIncomeSortDir('desc');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMonth]);

  // 지출 폼
  const resetExpenseForm = () => {
    setItemName('');
    setExpenseAmount('');
    setExpenseDate(todayYmd());
    setPaymentMethod('카드');
    setBudgetType('생활비');
    setCategoryId(categories.length > 0 ? categories[0].id : 0);
    setExpenseMemo('');
    setExpenseAccountId('');
    setExpenseSavingsId('');
    setEditingExpense(null);
  };

  const openExpenseCreateModal = () => {
    resetExpenseForm();
    setIsExpenseModalOpen(true);
  };

  const openExpenseEditModal = (expense: DailyExpense) => {
    setEditingExpense(expense);
    setItemName(expense.itemName);
    setExpenseAmount(formatNumber(expense.amount));
    setExpenseDate(expense.expenseDate);
    setPaymentMethod(expense.paymentMethod);
    setBudgetType(expense.budgetType);
    setCategoryId(expense.categoryId || categories[0]?.id || 0);
    setExpenseMemo(expense.memo || '');
    setExpenseAccountId(expense.cashAccountId ? String(expense.cashAccountId) : '');
    setExpenseSavingsId(expense.savingsId ? String(expense.savingsId) : '');
    setIsExpenseModalOpen(true);
  };

  const pickSavings = (v: string, s?: SavingsOption) => {
    setExpenseSavingsId(v);
    if (!s) return;
    if (!itemName.trim()) setItemName(s.name);
    if (!expenseAmount) setExpenseAmount(formatNumber(s.monthlyAmount));
    if (paymentMethod === '카드') setPaymentMethod('이체');
  };
  const savingsName = (id?: number | null) => (id ? savingsList.find(s => s.id === id)?.name ?? '적금' : null);

  const handleExpenseSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const expenseSettleMonth = getSettleMonthForDate(expenseDate);
    const resolvedBudgetId = budgetMap[expenseSettleMonth] || monthlyBudgetId;
    if (!resolvedBudgetId) {
      show(`${expenseSettleMonth} 월별 예산이 없습니다. 설정에서 먼저 예산을 등록해주세요.`, 'error');
      return;
    }
    const requestData = {
      monthlyBudgetId: resolvedBudgetId,
      categoryId,
      itemName,
      amount: parseNumber(expenseAmount),
      expenseDate,
      settleMonth: expenseSettleMonth,
      paymentMethod,
      budgetType,
      memo: expenseMemo,
      cashAccountId: expenseAccountId ? Number(expenseAccountId) : null,
      savingsId: expenseSavingsId ? Number(expenseSavingsId) : null,
    };
    try {
      if (editingExpense?.id) {
        await api.put(`/daily-expenses/${editingExpense.id}`, requestData);
      } else {
        await api.post('/daily-expenses', requestData);
      }
      setIsExpenseModalOpen(false);
      resetExpenseForm();
      fetchExpenses();
    } catch (error: any) {
      const msg = error?.response?.status
        ? `${error.response.status} - ${JSON.stringify(error.response.data)}`
        : error?.message || '네트워크 오류';
      show(`저장 실패: ${msg}`, 'error');
    }
  };

  const handleExpenseDelete = async (id: number) => {
    if (!(await confirm({ title: '이 지출을 삭제할까요?', message: '예산 소진율과 현금 잔액이 다시 계산돼요.', confirmText: '삭제', tone: 'danger' }))) return;
    try {
      await api.delete(`/daily-expenses/${id}`);
      fetchExpenses();
    } catch (error) {
      console.error('삭제 실패:', error);
    }
  };

  // 수입 폼
  const resetIncomeForm = () => {
    setIncomeAmount('');
    setIncomeDate(todayYmd());
    setSource('');
    setIncomeMemo('');
    setIncomeAccountId('');
    setEditingIncome(null);
  };

  const openIncomeCreateModal = () => {
    resetIncomeForm();
    setIsIncomeModalOpen(true);
  };

  const openIncomeEditModal = (item: Income) => {
    setEditingIncome(item);
    setIncomeAmount(formatNumber(item.amount));
    setIncomeDate(item.incomeDate);
    setSource(item.source || '');
    setIncomeMemo(item.memo || '');
    setIncomeAccountId(item.cashAccountId ? String(item.cashAccountId) : '');
    setIsIncomeModalOpen(true);
  };

  const handleIncomeSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      memberId: getStoredMemberId(),
      amount: parseNumber(incomeAmount),
      incomeDate,
      settleMonth: getSettleMonthForDate(incomeDate),
      source,
      memo: incomeMemo,
      cashAccountId: incomeAccountId ? Number(incomeAccountId) : null,
    };
    try {
      if (editingIncome) {
        await api.put(`/incomes/${editingIncome.id}`, body);
      } else {
        await api.post('/incomes', body);
      }
      setIsIncomeModalOpen(false);
      resetIncomeForm();
      fetchIncomes();
    } catch (error) {
      console.error('저장 실패:', error);
      show('저장 실패', 'error');
    }
  };

  const handleIncomeDelete = async (id: number) => {
    if (!(await confirm({ title: '이 수입을 삭제할까요?', message: '현금 잔액이 다시 계산돼요.', confirmText: '삭제', tone: 'danger' }))) return;
    try {
      await api.delete(`/incomes/${id}`);
      fetchIncomes();
    } catch (error) {
      console.error('삭제 실패:', error);
    }
  };


  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalIncome = incomes.reduce((sum, i) => sum + i.amount, 0);

  const isFiltered = searchQuery.trim() !== '' || filterCategoryId !== null || filterBudgetType !== null;
  const filteredExpenses = (() => {
    let list = isFiltered ? expenses.filter(e => {
      if (filterBudgetType !== null && e.budgetType !== filterBudgetType) return false;
      if (filterCategoryId !== null && e.categoryId !== filterCategoryId) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const inName = (e.itemName || '').toLowerCase().includes(q);
        const inCategory = (e.categoryName || e.category?.name || '').toLowerCase().includes(q);
        const inMemo = (e.memo || '').toLowerCase().includes(q);
        if (!inName && !inCategory && !inMemo) return false;
      }
      return true;
    }) : [...expenses];

    if (sortKey) {
      list.sort((a, b) => {
        let va: string | number = '';
        let vb: string | number = '';
        if (sortKey === 'amount') { va = a.amount; vb = b.amount; }
        else if (sortKey === 'expenseDate') { va = a.expenseDate || ''; vb = b.expenseDate || ''; }
        else if (sortKey === 'itemName') { va = a.itemName || ''; vb = b.itemName || ''; }
        else if (sortKey === 'categoryName') { va = (a.categoryName || a.category?.name || ''); vb = (b.categoryName || b.category?.name || ''); }
        else if (sortKey === 'paymentMethod') { va = a.paymentMethod || ''; vb = b.paymentMethod || ''; }
        else if (sortKey === 'budgetType') { va = a.budgetType || ''; vb = b.budgetType || ''; }
        if (va < vb) return sortDir === 'asc' ? -1 : 1;
        if (va > vb) return sortDir === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return list;
  })();

  const handleSort = (key: typeof sortKey) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const SortIcon = ({ col }: { col: typeof sortKey }) => {
    if (sortKey !== col) return <span className="ml-1 text-slate-300">↕</span>;
    return <span className="ml-1 text-primary-500">{sortDir === 'desc' ? '↓' : '↑'}</span>;
  };

  const resetFilters = () => {
    setSearchQuery('');
    setFilterCategoryId(null);
    setFilterBudgetType(null);
  };

  const filteredIncomes = (() => {
    let list = incomeSearchQuery.trim()
      ? incomes.filter(i => {
          const q = incomeSearchQuery.trim().toLowerCase();
          return (i.source || '').toLowerCase().includes(q) || (i.memo || '').toLowerCase().includes(q);
        })
      : [...incomes];
    if (incomeSortKey) {
      list.sort((a, b) => {
        let va: string | number = '';
        let vb: string | number = '';
        if (incomeSortKey === 'amount') { va = a.amount; vb = b.amount; }
        else if (incomeSortKey === 'incomeDate') { va = a.incomeDate || ''; vb = b.incomeDate || ''; }
        else if (incomeSortKey === 'source') { va = a.source || ''; vb = b.source || ''; }
        if (va < vb) return incomeSortDir === 'asc' ? -1 : 1;
        if (va > vb) return incomeSortDir === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return list;
  })();

  const handleIncomeSort = (key: typeof incomeSortKey) => {
    if (incomeSortKey === key) {
      setIncomeSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setIncomeSortKey(key);
      setIncomeSortDir('desc');
    }
  };

  const IncomeSortIcon = ({ col }: { col: typeof incomeSortKey }) => {
    if (incomeSortKey !== col) return <span className="ml-1 text-slate-300">↕</span>;
    return <span className="ml-1 text-blue-500">{incomeSortDir === 'desc' ? '↓' : '↑'}</span>;
  };

  const EditIcon = () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
    </svg>
  );
  const DeleteIcon = () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  );

  return (
    <div className="space-y-6">
      <Toast toast={toast} />
      {/* 헤더 */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <p className="text-xs font-medium text-slate-400 dark:text-slate-500 mb-1">
            {selectedMonth.replace('-', '년 ')}월
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-dark-text">지출 / 수입</h1>
          <p className="text-sm text-slate-400 dark:text-dark-muted mt-1">
            지출 <span className="font-semibold text-rose-500 tabular-nums">-{totalExpense.toLocaleString()}원</span>
            <span className="mx-2 text-slate-300">·</span>
            수입 <span className="font-semibold text-blue-500 tabular-nums">+{totalIncome.toLocaleString()}원</span>
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="text-sm px-3 py-1.5 rounded-full border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-card text-slate-600 dark:text-dark-text focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            {monthOptions.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          {activeTab === 'expense' ? (
            <button onClick={openExpenseCreateModal} className="px-4 py-1.5 bg-primary-600 text-white rounded-full text-sm font-medium hover:bg-primary-700 transition-colors">
              + 지출
            </button>
          ) : (
            <button onClick={openIncomeCreateModal} className="px-4 py-1.5 bg-blue-600 text-white rounded-full text-sm font-medium hover:bg-blue-700 transition-colors">
              + 수입
            </button>
          )}
        </div>
      </div>

      {/* 탭 */}
      <div className="flex border-b border-slate-200 dark:border-dark-border">
        <button
          onClick={() => setActiveTab('expense')}
          className={`px-6 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'expense'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-dark-muted'
          }`}
        >
          지출 {expenses.length > 0 && <span className="ml-1 text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full">{expenses.length}</span>}
        </button>
        <button
          onClick={() => setActiveTab('income')}
          className={`px-6 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'income'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-dark-muted'
          }`}
        >
          수입 {incomes.length > 0 && <span className="ml-1 text-xs bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded-full">{incomes.length}</span>}
        </button>
      </div>

      {/* 지출 필터 바 */}
      {activeTab === 'expense' && (
        <div className="space-y-2.5">
          {/* 통합 검색 */}
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="항목명, 카테고리, 메모 검색..."
              className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-card text-sm dark:text-dark-text focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-lg leading-none">×</button>
            )}
          </div>

          {/* 칩 필터 */}
          <div className="flex flex-col gap-2">
            {/* 예산구분 칩 (고정 3개 + 이번 달 활성 추가 항목) */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {['전체', ...budgetTypeOptions].map(type => (
                <button
                  key={type}
                  onClick={() => setFilterBudgetType(type === '전체' ? null : type)}
                  className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                    (type === '전체' ? filterBudgetType === null : filterBudgetType === type)
                      ? 'bg-primary-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
            {/* 카테고리 칩 */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              <button
                onClick={() => setFilterCategoryId(null)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  filterCategoryId === null
                    ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
              >
                전체 카테고리
              </button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setFilterCategoryId(cat.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                    filterCategoryId === cat.id
                      ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                  }`}
                >
                  {cat.icon} {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* 결과 카운트 · 초기화 */}
          {isFiltered && (
            <div className="flex items-center justify-between text-xs px-0.5">
              <span className="text-slate-400">{filteredExpenses.length}건 검색됨</span>
              <button onClick={resetFilters} className="text-primary-600 dark:text-primary-400 font-medium hover:underline">필터 초기화</button>
            </div>
          )}
        </div>
      )}

      {/* 지출 목록 */}
      {activeTab === 'expense' && (
        <div className="bg-white dark:bg-dark-card rounded-2xl shadow-[0_1px_8px_rgba(0,0,0,0.06)] dark:shadow-none overflow-hidden">
          {expenses.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-400">등록된 지출 내역이 없습니다.</p>
          ) : filteredExpenses.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-400">검색 결과가 없습니다.</p>
          ) : (
            <>
              {/* 모바일 카드 */}
              <div className="divide-y divide-slate-50 dark:divide-dark-border/50 lg:hidden">
                {filteredExpenses.map(item => (
                  <div key={item.id} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs text-slate-400 tabular-nums">{item.expenseDate?.substring(5)}</span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            item.paymentMethod === '카드'
                              ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                          }`}>{item.paymentMethod}</span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            item.budgetType === '생활비'
                              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                              : item.budgetType === '투자'
                              ? 'bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400'
                              : 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'
                          }`}>{item.budgetType}</span>
                          {item.savingsId && <SavingsBadge name={savingsName(item.savingsId)} />}
                        </div>
                        <p className="text-sm font-medium text-slate-800 dark:text-dark-text mt-1">{item.itemName}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{item.categoryName || item.category?.name || ''}{item.memo ? ` · ${item.memo}` : ''}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-semibold text-rose-500 tabular-nums">-{item.amount?.toLocaleString()}원</span>
                        <button onClick={() => openExpenseEditModal(item)} className="p-1 text-slate-300 hover:text-primary-500 transition-colors"><EditIcon /></button>
                        <button onClick={() => item.id && handleExpenseDelete(item.id)} className="p-1 text-slate-300 hover:text-rose-500 transition-colors"><DeleteIcon /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* 데스크탑 테이블 */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50/80 dark:bg-slate-800/30 text-xs font-medium text-slate-400 dark:text-slate-500">
                      <th className="px-6 py-3 cursor-pointer select-none hover:text-slate-600 dark:hover:text-slate-300" onClick={() => handleSort('expenseDate')}>날짜<SortIcon col="expenseDate" /></th>
                      <th className="px-6 py-3 cursor-pointer select-none hover:text-slate-600 dark:hover:text-slate-300" onClick={() => handleSort('itemName')}>항목명<SortIcon col="itemName" /></th>
                      <th className="px-6 py-3 cursor-pointer select-none hover:text-slate-600 dark:hover:text-slate-300" onClick={() => handleSort('categoryName')}>카테고리<SortIcon col="categoryName" /></th>
                      <th className="px-6 py-3 text-right cursor-pointer select-none hover:text-slate-600 dark:hover:text-slate-300" onClick={() => handleSort('amount')}>금액<SortIcon col="amount" /></th>
                      <th className="px-6 py-3 text-center cursor-pointer select-none hover:text-slate-600 dark:hover:text-slate-300" onClick={() => handleSort('paymentMethod')}>결제<SortIcon col="paymentMethod" /></th>
                      <th className="px-6 py-3 text-center cursor-pointer select-none hover:text-slate-600 dark:hover:text-slate-300" onClick={() => handleSort('budgetType')}>구분<SortIcon col="budgetType" /></th>
                      <th className="px-6 py-3 text-center">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-dark-border/50">
                    {filteredExpenses.map((item) => (
                      <tr key={item.id} className="hover:bg-primary-50/30 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-3.5 text-sm text-slate-400 tabular-nums">{item.expenseDate?.substring(5)}</td>
                        <td className="px-6 py-3.5">
                          <div className="text-sm font-medium text-slate-800 dark:text-dark-text">
                            {item.itemName}{item.savingsId && <SavingsBadge name={savingsName(item.savingsId)} />}
                          </div>
                          {item.memo && <div className="text-xs text-slate-400 mt-0.5">{item.memo}</div>}
                        </td>
                        <td className="px-6 py-3.5 text-sm text-slate-400 dark:text-dark-muted">
                          {item.categoryName || item.category?.name || '-'}
                        </td>
                        <td className="px-6 py-3.5 text-sm text-right font-semibold tabular-nums text-rose-500">
                          -{item.amount?.toLocaleString()}원
                        </td>
                        <td className="px-6 py-3.5 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                            item.paymentMethod === '카드'
                              ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                          }`}>{item.paymentMethod}</span>
                        </td>
                        <td className="px-6 py-3.5 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                            item.budgetType === '생활비'
                              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                              : item.budgetType === '투자'
                              ? 'bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400'
                              : 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'
                          }`}>{item.budgetType}</span>
                        </td>
                        <td className="px-6 py-3.5 text-center">
                          <div className="flex justify-center gap-2">
                            <button onClick={() => openExpenseEditModal(item)} className="text-slate-300 hover:text-primary-500 transition-colors"><EditIcon /></button>
                            <button onClick={() => item.id && handleExpenseDelete(item.id)} className="text-slate-300 hover:text-rose-500 transition-colors"><DeleteIcon /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* 수입 필터 바 */}
      {activeTab === 'income' && (
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={incomeSearchQuery}
            onChange={e => setIncomeSearchQuery(e.target.value)}
            placeholder="출처, 메모 검색..."
            className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-card text-sm dark:text-dark-text focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {incomeSearchQuery && (
            <button onClick={() => setIncomeSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-lg leading-none">×</button>
          )}
        </div>
      )}

      {/* 수입 목록 */}
      {activeTab === 'income' && (
        <div className="bg-white dark:bg-dark-card rounded-2xl shadow-[0_1px_8px_rgba(0,0,0,0.06)] dark:shadow-none overflow-hidden">
          {incomes.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-400">등록된 수입 내역이 없습니다.</p>
          ) : filteredIncomes.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-400">검색 결과가 없습니다.</p>
          ) : (
            <>
              {/* 모바일 카드 */}
              <div className="divide-y divide-slate-50 dark:divide-dark-border/50 lg:hidden">
                {filteredIncomes.map(item => (
                  <div key={item.id} className="px-4 py-3 flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400 tabular-nums">{item.incomeDate?.substring(5)}</span>
                        <span className="text-sm font-medium text-slate-800 dark:text-dark-text">{item.source || '-'}</span>
                      </div>
                      {item.memo && <p className="text-xs text-slate-400 mt-0.5">{item.memo}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-semibold text-blue-500 tabular-nums">+{item.amount.toLocaleString()}원</span>
                      <button onClick={() => openIncomeEditModal(item)} className="p-1 text-slate-300 hover:text-blue-500 transition-colors"><EditIcon /></button>
                      <button onClick={() => handleIncomeDelete(item.id)} className="p-1 text-slate-300 hover:text-rose-500 transition-colors"><DeleteIcon /></button>
                    </div>
                  </div>
                ))}
              </div>

              {/* 데스크탑 테이블 */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50/80 dark:bg-slate-800/30 text-xs font-medium text-slate-400 dark:text-slate-500">
                      <th className="px-6 py-3 cursor-pointer select-none hover:text-slate-600 dark:hover:text-slate-300" onClick={() => handleIncomeSort('incomeDate')}>날짜<IncomeSortIcon col="incomeDate" /></th>
                      <th className="px-6 py-3 cursor-pointer select-none hover:text-slate-600 dark:hover:text-slate-300" onClick={() => handleIncomeSort('source')}>출처<IncomeSortIcon col="source" /></th>
                      <th className="px-6 py-3 text-right cursor-pointer select-none hover:text-slate-600 dark:hover:text-slate-300" onClick={() => handleIncomeSort('amount')}>금액<IncomeSortIcon col="amount" /></th>
                      <th className="px-6 py-3">메모</th>
                      <th className="px-6 py-3 text-center">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-dark-border/50">
                    {filteredIncomes.map((item) => (
                      <tr key={item.id} className="hover:bg-primary-50/30 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-3.5 text-sm text-slate-400 tabular-nums">{item.incomeDate?.substring(5)}</td>
                        <td className="px-6 py-3.5 text-sm font-medium text-slate-800 dark:text-dark-text">{item.source || '-'}</td>
                        <td className="px-6 py-3.5 text-sm text-right font-semibold tabular-nums text-blue-500">+{item.amount.toLocaleString()}원</td>
                        <td className="px-6 py-3.5 text-sm text-slate-400">{item.memo || '-'}</td>
                        <td className="px-6 py-3.5 text-center">
                          <div className="flex justify-center gap-2">
                            <button onClick={() => openIncomeEditModal(item)} className="text-slate-300 hover:text-blue-500 transition-colors"><EditIcon /></button>
                            <button onClick={() => handleIncomeDelete(item.id)} className="text-slate-300 hover:text-rose-500 transition-colors"><DeleteIcon /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* 지출 모달 */}
      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-dark-card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 max-h-[92dvh] overflow-y-auto overscroll-contain themed-scrollbar">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold dark:text-dark-text">
                {editingExpense ? '지출 수정' : '새 지출 등록'}
              </h3>
              <button onClick={() => setIsExpenseModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl">×</button>
            </div>
            <form className="space-y-4" onSubmit={handleExpenseSave}>
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-dark-muted">항목명</label>
                <input type="text" value={itemName} onChange={(e) => setItemName(e.target.value)}
                  className="w-full p-2.5 rounded-lg border dark:bg-dark-bg dark:border-dark-border dark:text-dark-text outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="예: 이마트, 주유소" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1 dark:text-dark-muted">금액</label>
                  <input type="text" value={expenseAmount} onChange={(e) => setExpenseAmount(formatNumber(e.target.value))}
                    className="w-full p-2.5 rounded-lg border dark:bg-dark-bg dark:border-dark-border dark:text-dark-text outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="0" required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 dark:text-dark-muted">날짜</label>
                  <input type="date" value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full p-2.5 rounded-lg border dark:bg-dark-bg dark:border-dark-border dark:text-dark-text outline-none focus:ring-2 focus:ring-primary-500" />
                  <p className="text-xs text-slate-400 mt-1">
                    → <span className="font-medium text-primary-500">{getSettleMonthForDate(expenseDate)}</span> 정산
                  </p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-dark-muted">카테고리</label>
                <select value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}
                  className="w-full p-2.5 rounded-lg border dark:bg-dark-bg dark:border-dark-border dark:text-dark-text outline-none focus:ring-2 focus:ring-primary-500">
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1 dark:text-dark-muted">결제 수단</label>
                  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full p-2.5 rounded-lg border dark:bg-dark-bg dark:border-dark-border dark:text-dark-text outline-none focus:ring-2 focus:ring-primary-500">
                    <option value="카드">카드</option>
                    <option value="현금">현금</option>
                    <option value="이체">이체</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 dark:text-dark-muted">예산 구분</label>
                  <select value={budgetType} onChange={(e) => setBudgetType(e.target.value as BudgetType)}
                    className="w-full p-2.5 rounded-lg border dark:bg-dark-bg dark:border-dark-border dark:text-dark-text outline-none focus:ring-2 focus:ring-primary-500">
                    {/* 수정 중인 지출의 budgetType이 이번 달 활성 목록에 없어도(과거 항목명 변경 등) select에 표시되도록 병합 */}
                    {Array.from(new Set([...budgetTypeOptions, budgetType])).map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>
              <SavingsSelect list={savingsList} value={expenseSavingsId} onChange={pickSavings} />
              <ExpenseAccountField accounts={cashAccounts} value={expenseAccountId} onChange={setExpenseAccountId} paymentMethod={paymentMethod} />
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-dark-muted">메모 (선택)</label>
                <input type="text" value={expenseMemo} onChange={(e) => setExpenseMemo(e.target.value)}
                  className="w-full p-2.5 rounded-lg border dark:bg-dark-bg dark:border-dark-border dark:text-dark-text outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="메모" />
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setIsExpenseModalOpen(false)}
                  className="flex-1 py-3 border border-slate-200 dark:border-dark-border rounded-lg font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors dark:text-dark-text">
                  취소
                </button>
                <button type="submit"
                  className="flex-1 py-3 bg-primary-600 text-white rounded-lg font-bold hover:bg-primary-700 transition-colors">
                  {editingExpense ? '수정하기' : '저장하기'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 수입 모달 */}
      {isIncomeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-dark-card w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 max-h-[92dvh] overflow-y-auto overscroll-contain themed-scrollbar">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold dark:text-dark-text">
                {editingIncome ? '수입 수정' : '수입 등록'}
              </h3>
              <button onClick={() => setIsIncomeModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl">×</button>
            </div>
            <form onSubmit={handleIncomeSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1 dark:text-dark-muted">금액</label>
                  <input type="text" value={incomeAmount} onChange={(e) => setIncomeAmount(formatNumber(e.target.value))}
                    className="w-full p-2.5 rounded-lg border dark:bg-dark-bg dark:border-dark-border dark:text-dark-text outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="0" required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 dark:text-dark-muted">날짜</label>
                  <input type="date" value={incomeDate} onChange={(e) => setIncomeDate(e.target.value)}
                    className="w-full p-2.5 rounded-lg border dark:bg-dark-bg dark:border-dark-border dark:text-dark-text outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-dark-muted">출처</label>
                <input type="text" value={source} onChange={(e) => setSource(e.target.value)}
                  className="w-full p-2.5 rounded-lg border dark:bg-dark-bg dark:border-dark-border dark:text-dark-text outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="예: 은행이자, 환급금" />
              </div>
              {cashAccounts.length > 0 && (
                <CashAccountSelect accounts={cashAccounts} value={incomeAccountId} onChange={setIncomeAccountId}
                  label="들어온 계좌" hint="저장하면 현금 자산·자산 현황 잔액에 바로 반영돼요" />
              )}
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-dark-muted">메모 (선택)</label>
                <input type="text" value={incomeMemo} onChange={(e) => setIncomeMemo(e.target.value)}
                  className="w-full p-2.5 rounded-lg border dark:bg-dark-bg dark:border-dark-border dark:text-dark-text outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="메모" />
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setIsIncomeModalOpen(false)}
                  className="flex-1 py-3 border border-slate-200 dark:border-dark-border rounded-lg font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors dark:text-dark-text">
                  취소
                </button>
                <button type="submit"
                  className="flex-1 py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors">
                  {editingIncome ? '수정하기' : '저장하기'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
