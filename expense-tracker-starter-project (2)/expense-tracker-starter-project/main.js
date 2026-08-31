const STORAGE_KEY = 'expenseTrackerTransactions';
let transactions = loadTransactions();
let editingTransactionId = null;
let searchQuery = '';

const incomeList = document.querySelector('#incomeList');
const expenseList = document.querySelector('#expenseList');
const transactionForm = document.querySelector('#transactionForm');
const titleInput = document.querySelector('#transactionFormTitleInput');
const amountInput = document.querySelector('#transactionFormAmountInput');
const dateInput = document.querySelector('#transactionFormDateInput');
const typeSelect = document.querySelector('#transactionFormTypeSelect');
const searchInput = document.querySelector('#searchTransactionFormTitleInput');
const formHeading = document.querySelector('#form-heading');
const balanceAmount = document.querySelector('.tracker-summary__balance-amount');
const incomeAmount = document.querySelector('.tracker-summary__stat-amount--income');
const expenseAmount = document.querySelector('.tracker-summary__stat-amount--expense');

function loadTransactions() {
	try {
		const storedTransactions = localStorage.getItem(STORAGE_KEY);
		const parsedTransactions = storedTransactions ? JSON.parse(storedTransactions) : [];
		if (!Array.isArray(parsedTransactions)) return [];
		return parsedTransactions
			.filter((transaction) => transaction && typeof transaction === 'object')
			.map((transaction) => ({
				id: transaction.id ?? +new Date(),
				title: String(transaction.title ?? '').trim(),
				amount: Number(transaction.amount),
				date: String(transaction.date ?? ''),
				type: transaction.type === 'expense' ? 'expense' : 'income'
			}))
			.filter((transaction) => transaction.title && Number.isFinite(transaction.amount) && transaction.amount > 0);
	} catch (error) {
		return [];
	}
}

function saveTransactions() {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
	} catch (error) {
		console.error('Transaksi tidak dapat disimpan.', error);
	}
}

function notifyTransactionsUpdated() {
	saveTransactions();
	document.dispatchEvent(new Event('transaction:updated'));
}

function formatCurrency(amount) {
	return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}

function createTransactionCard(transaction) {
	const card = document.createElement('div');
	card.className = 'tracker-transaction-item';
	card.setAttribute('data-testid', 'transactionItem');

	const icon = document.createElement('div');
	icon.className = `tracker-transaction-item__icon tracker-transaction-item__icon--${transaction.type}`;
	icon.textContent = transaction.type === 'income' ? '+' : '-';

	const detail = document.createElement('div');
	detail.className = 'tracker-transaction-item__detail';
	const title = document.createElement('h3');
	title.className = 'tracker-transaction-item__title';
	title.setAttribute('data-testid', 'transactionItemTitle');
	title.textContent = transaction.title;

	const date = document.createElement('p');
	date.className = 'tracker-transaction-item__date';
	date.setAttribute('data-testid', 'transactionItemDate');
	date.textContent = `Tanggal: ${transaction.date || '-'}`;
	detail.append(title, date);

	const right = document.createElement('div');
	right.className = 'tracker-transaction-item__right';
	const amount = document.createElement('p');
	amount.className = `tracker-transaction-item__amount tracker-transaction-item__amount--${transaction.type}`;
	amount.setAttribute('data-testid', 'transactionItemAmount');
	amount.textContent = `Nominal: ${formatCurrency(transaction.amount)}`;

	const type = document.createElement('p');
	type.setAttribute('data-testid', 'transactionItemType');
	type.textContent = `Tipe: ${transaction.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}`;

	const actions = document.createElement('div');
	actions.className = 'tracker-transaction-item__actions';
	const editButton = document.createElement('button');
	editButton.type = 'button';
	editButton.className = 'tracker-transaction-item__btn';
	editButton.textContent = 'Edit';
	editButton.setAttribute('data-testid', 'transactionItemEditButton');
	editButton.addEventListener('click', () => startEditing(transaction.id));

	const changeTypeButton = document.createElement('button');
	changeTypeButton.type = 'button';
	changeTypeButton.className = 'tracker-transaction-item__btn';
	changeTypeButton.textContent = 'Ubah Tipe';
	changeTypeButton.setAttribute('data-testid', 'transactionItemEditTypeButton');
	changeTypeButton.addEventListener('click', () => changeTransactionType(transaction.id));

	const deleteButton = document.createElement('button');
	deleteButton.type = 'button';
	deleteButton.className = 'tracker-transaction-item__btn';
	deleteButton.textContent = 'Hapus';
	deleteButton.setAttribute('data-testid', 'transactionItemDeleteButton');
	deleteButton.addEventListener('click', () => deleteTransaction(transaction.id));

	actions.append(editButton, changeTypeButton, deleteButton);
	right.append(amount, type, actions);
	card.append(icon, detail, right);
	return card;
}

function createEmptyState(message) {
	const emptyState = document.createElement('p');
	emptyState.className = 'tracker-transaction-list__empty';
	emptyState.textContent = message;
	return emptyState;
}

function renderTransactions() {
	incomeList.replaceChildren();
	expenseList.replaceChildren();
	const visibleTransactions = transactions.filter((transaction) =>
		transaction.title.toLowerCase().includes(searchQuery)
	);

	visibleTransactions.forEach((transaction) => {
		const list = transaction.type === 'income' ? incomeList : expenseList;
		list.appendChild(createTransactionCard(transaction));
	});

	if (!incomeList.childElementCount) incomeList.appendChild(createEmptyState(searchQuery ? 'Pemasukan tidak ditemukan.' : 'Belum ada pemasukan.'));
	if (!expenseList.childElementCount) expenseList.appendChild(createEmptyState(searchQuery ? 'Pengeluaran tidak ditemukan.' : 'Belum ada pengeluaran.'));
}

function updateDashboard() {
	const totalIncome = transactions
		.filter((transaction) => transaction.type === 'income')
		.reduce((total, transaction) => total + transaction.amount, 0);
	const totalExpense = transactions
		.filter((transaction) => transaction.type === 'expense')
		.reduce((total, transaction) => total + transaction.amount, 0);
	balanceAmount.textContent = formatCurrency(totalIncome - totalExpense);
	incomeAmount.textContent = formatCurrency(totalIncome);
	expenseAmount.textContent = formatCurrency(totalExpense);
}

function resetForm() {
	transactionForm.reset();
	editingTransactionId = null;
	formHeading.textContent = 'Tambah Pencatatan Baru';
}

function startEditing(transactionId) {
	const transaction = transactions.find((item) => String(item.id) === String(transactionId));
	if (!transaction) return;
	editingTransactionId = transaction.id;
	titleInput.value = transaction.title;
	amountInput.value = transaction.amount;
	dateInput.value = transaction.date;
	typeSelect.value = transaction.type;
	formHeading.textContent = 'Edit Pencatatan';
	titleInput.focus();
}

function deleteTransaction(transactionId) {
	transactions = transactions.filter((transaction) => String(transaction.id) !== String(transactionId));
	if (String(editingTransactionId) === String(transactionId)) resetForm();
	notifyTransactionsUpdated();
}

function changeTransactionType(transactionId) {
	const transaction = transactions.find((item) => String(item.id) === String(transactionId));
	if (!transaction) return;
	transaction.type = transaction.type === 'income' ? 'expense' : 'income';
	notifyTransactionsUpdated();
}

transactionForm.addEventListener('submit', (event) => {
	event.preventDefault();
	const title = titleInput.value.trim();
	const amount = Number(amountInput.value);
	if (!title) {
		alert('Judul transaksi wajib diisi.');
		return;
	}
	if (!Number.isFinite(amount) || amount < 1) {
		alert('Nominal transaksi harus minimal Rp1.');
		return;
	}

	const transactionData = {
		title,
		amount,
		date: dateInput.value,
		type: typeSelect.value
	};
	if (editingTransactionId !== null) {
		const transaction = transactions.find((item) => String(item.id) === String(editingTransactionId));
		if (transaction) Object.assign(transaction, transactionData);
	} else {
		transactions.push({ id: +new Date(), ...transactionData });
	}
	resetForm();
	notifyTransactionsUpdated();
});

searchInput.addEventListener('input', () => {
	searchQuery = searchInput.value.trim().toLowerCase();
	renderTransactions();
});

document.querySelector('#searchTransactionForm').addEventListener('submit', (event) => {
	event.preventDefault();
});

document.addEventListener('transaction:updated', () => {
	renderTransactions();
	updateDashboard();
});

document.dispatchEvent(new Event('transaction:updated'));