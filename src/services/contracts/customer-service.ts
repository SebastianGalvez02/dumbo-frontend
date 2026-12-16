import type {
  ChangeAccountStatusInput,
  Customer,
  RegisterCustomerInput,
  UpdateCustomerInput,
} from "@/types/users";

export interface CustomerService {
  list(): Promise<Customer[]>;

  register(input: RegisterCustomerInput): Promise<Customer>;

  registerByEmployee(
    input: RegisterCustomerInput,
  ): Promise<Customer>;

  update(
    customerId: number,
    input: UpdateCustomerInput,
  ): Promise<Customer>;

  changeStatus(
    customerId: number,
    input: ChangeAccountStatusInput,
  ): Promise<Customer>;
}