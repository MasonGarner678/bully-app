/**
 * Budget route — redirects to finance home where BudgetCard lives.
 */
import { Redirect } from 'expo-router';

export default function FinanceBudgetScreen() {
  return <Redirect href="/finance" />;
}
