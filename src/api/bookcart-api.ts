import { APIRequestContext, APIResponse } from "@playwright/test";
import type { RegistrationPayload } from "../utils/test-data";

export interface BookDto {
  bookId: number;
  title: string;
  author: string;
  category: string;
  price: number;
  coverFileName: string;
}

export interface CategoryDto {
  categoryId: number;
  categoryName: string;
}

export interface AuthenticatedUserDto {
  userId: number;
  username: string;
  userTypeName: string;
}

export interface LoginResponseDto {
  token: string;
  userDetails: AuthenticatedUserDto;
}

export interface CartItemDto {
  book: BookDto;
  quantity: number;
}

export interface OrderDto {
  orderId: string;
  orderDetails: CartItemDto[];
  cartTotal: number;
  orderDate: string;
}

export class BookCartApi {
  constructor(private readonly request: APIRequestContext) {}

  private authHeaders(token?: string): Record<string, string> {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async login(username: string, password: string): Promise<APIResponse> {
    return this.request.post("/api/Login", {
      data: { username, password },
    });
  }

  async loginAndGetSession(
    username: string,
    password: string,
  ): Promise<LoginResponseDto> {
    const res = await this.login(username, password);
    if (!res.ok()) {
      throw new Error(`Login failed for ${username}: HTTP ${res.status()}`);
    }
    return (await res.json()) as LoginResponseDto;
  }

  async registerUser(payload: RegistrationPayload): Promise<APIResponse> {
    return this.request.post("/api/User", {
      data: payload,
    });
  }

  async validateUserName(username: string): Promise<APIResponse> {
    return this.request.get(
      `/api/User/validateUserName/${encodeURIComponent(username)}`,
    );
  }

  /**
   * Registers a user via API and retries when upstream BookCart drops the write.
   * Upstream `UserController.Post` calls `_userService.RegisterUser(user)` without `await`,
   * so the scoped EF Core `DbContext` may be disposed before `SaveChangesAsync()` completes.
   */
  async registerAndLogin(
    payload: RegistrationPayload,
  ): Promise<LoginResponseDto> {
    let lastStatus = 0;

    for (let attempt = 1; attempt <= 5; attempt++) {
      const regRes = await this.registerUser(payload);
      if (!regRes.ok()) {
        throw new Error(
          `Registration failed for ${payload.username}: HTTP ${regRes.status()}`,
        );
      }

      for (let poll = 0; poll < 6; poll++) {
        const loginRes = await this.login(payload.username, payload.password);
        lastStatus = loginRes.status();
        if (loginRes.ok()) {
          return (await loginRes.json()) as LoginResponseDto;
        }
        await new Promise((resolve) => setTimeout(resolve, 250));
      }

      // Only retry POST /api/User if the username was never persisted (still available)
      const checkRes = await this.validateUserName(payload.username);
      const stillAvailable = checkRes.ok() && (await checkRes.json()) === true;
      if (!stillAvailable) {
        break;
      }
    }

    throw new Error(
      `User ${payload.username} registered but login kept returning HTTP ${lastStatus}`,
    );
  }

  async getCartItemCount(userId: number): Promise<APIResponse> {
    return this.request.get(`/api/User/${userId}`);
  }

  async getBooks(): Promise<APIResponse> {
    return this.request.get("/api/Book");
  }

  async getAllBooks(): Promise<BookDto[]> {
    const res = await this.getBooks();
    if (!res.ok()) {
      throw new Error(`GET /api/Book failed: HTTP ${res.status()}`);
    }
    return (await res.json()) as BookDto[];
  }

  async getBookById(bookId: number): Promise<APIResponse> {
    return this.request.get(`/api/Book/${bookId}`);
  }

  async getCategories(): Promise<APIResponse> {
    return this.request.get("/api/Book/GetCategoriesList");
  }

  async getSimilarBooks(bookId: number): Promise<APIResponse> {
    return this.request.get(`/api/Book/GetSimilarBooks/${bookId}`);
  }

  async createBook(
    bookData: Omit<BookDto, "bookId" | "coverFileName">,
    token?: string,
  ): Promise<APIResponse> {
    return this.request.post("/api/Book", {
      headers: this.authHeaders(token),
      multipart: {
        bookFormData: JSON.stringify(bookData),
      },
    });
  }

  async updateBook(
    bookData: BookDto,
    token?: string,
  ): Promise<APIResponse> {
    return this.request.put("/api/Book", {
      headers: this.authHeaders(token),
      multipart: {
        bookFormData: JSON.stringify(bookData),
      },
    });
  }

  async deleteBook(bookId: number, token?: string): Promise<APIResponse> {
    return this.request.delete(`/api/Book/${bookId}`, {
      headers: this.authHeaders(token),
    });
  }

  async getCart(userId: number): Promise<APIResponse> {
    return this.request.get(`/api/ShoppingCart/${userId}`);
  }

  async addToCart(userId: number, bookId: number): Promise<APIResponse> {
    return this.request.post(`/api/ShoppingCart/AddToCart/${userId}/${bookId}`);
  }

  async decrementCartItem(
    userId: number,
    bookId: number,
  ): Promise<APIResponse> {
    return this.request.put(`/api/ShoppingCart/${userId}/${bookId}`);
  }

  async removeCartItem(userId: number, bookId: number): Promise<APIResponse> {
    return this.request.delete(`/api/ShoppingCart/${userId}/${bookId}`);
  }

  async clearCart(userId: number): Promise<APIResponse> {
    return this.request.delete(`/api/ShoppingCart/${userId}`);
  }

  async mergeCart(
    oldUserId: number,
    newUserId: number,
    token?: string,
  ): Promise<APIResponse> {
    return this.request.get(
      `/api/ShoppingCart/SetShoppingCart/${oldUserId}/${newUserId}`,
      { headers: this.authHeaders(token) },
    );
  }

  async checkout(
    userId: number,
    orderDetails: CartItemDto[],
    cartTotal: number,
    token?: string,
  ): Promise<APIResponse> {
    return this.request.post(`/api/CheckOut/${userId}`, {
      headers: this.authHeaders(token),
      data: { orderDetails, cartTotal },
    });
  }

  async getOrders(userId: number, token?: string): Promise<APIResponse> {
    return this.request.get(`/api/Order/${userId}`, {
      headers: this.authHeaders(token),
    });
  }

  async getWishlist(userId: number): Promise<APIResponse> {
    return this.request.get(`/api/Wishlist/${userId}`);
  }

  async toggleWishlist(
    userId: number,
    bookId: number,
    token?: string,
  ): Promise<APIResponse> {
    return this.request.post(
      `/api/Wishlist/ToggleWishlist/${userId}/${bookId}`,
      { headers: this.authHeaders(token) },
    );
  }

  async clearWishlist(userId: number, token?: string): Promise<APIResponse> {
    return this.request.delete(`/api/Wishlist/${userId}`, {
      headers: this.authHeaders(token),
    });
  }
}

