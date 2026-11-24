# E-commerce Store — Product Catalogue API Contract

**Version:** 1.0  
**Project:** Simple E-commerce Store  
**Module:** Product Catalogue  
**Backend:** Node.js, Express, TypeScript  
**Database:** PostgreSQL  
**Status:** Proposed

---

## 1. Overview

The Product Catalogue API provides product information to the frontend. It supports retrieving products, searching by keyword and navigating through paginated results.

The API retrieves product information from PostgreSQL rather than using hardcoded frontend data.

## 2. Base URL

Development:

`http://localhost:3000/api`

All endpoints return JSON unless otherwise specified.

## 3. Endpoint: Retrieve Products

**HTTP Method:** GET

**Endpoint:** `/products`

**Description:** Retrieves a paginated list of products. Supports optional keyword searching.

### Query Parameters

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| search | string | No | Empty | Searches product titles and brands |
| page | integer | No | 1 | Specifies the results page |

**Pagination configuration:**

- Default page: 1
- Page size: 20 products
- Sorting: Newest products first, with ID as a secondary ordering field.
- Empty search: Returns all products, including out-of-stock ones.

### Example Requests

Retrieve all products:

`GET /api/products`

Retrieve page 2:

`GET /api/products?page=2`

Search for headphones:

`GET /api/products?search=headphones`

Search and paginate:

`GET /api/products?search=headphones&page=2`

### Successful Response

**HTTP Status:** 200 OK

```json
{
  "data": [
    {
      "id": 1,
      "slug": "wireless-headphones",
      "title": "Wireless Headphones",
      "brand": "SoundMax",
      "description": "Wireless headphones with noise cancellation.",
      "price": "2500.00",
      "imageUrl": "/images/headphones.jpg",
      "altText": "Black wireless headphones",
      "stockQuantity": 12
    },
    {
      "id": 2,
      "slug": "bluetooth-speaker",
      "title": "Bluetooth Speaker",
      "brand": "AudioPro",
      "description": "Portable Bluetooth speaker.",
      "price": "1800.00",
      "imageUrl": "/images/speaker.jpg",
      "altText": "Portable Bluetooth speaker",
      "stockQuantity": 8
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 2,
    "totalPages": 1
  }
}
```

### Response Fields

| Field | Type | Description |
| --- | --- | --- |
| data | array | Collection of products |
| id | integer | Unique product identifier |
| slug | string | URL-friendly product identifier |
| title | string | Product name |
| brand | string/null | Product brand |
| description | string/null | Product description |
| price | string | Product price with two decimal places |
| imageUrl | string/null | Product image location |
| altText | string/null | Accessible image description |
| stockQuantity | integer | Available stock quantity |
| pagination.page | integer | Current page |
| pagination.pageSize | integer | Maximum products per page |
| pagination.totalItems | integer | Total matching products |
| pagination.totalPages | integer | Total available pages |

**Note:** The example response illustrates the proposed contract. If the existing database uses different column names, map them in the backend rather than unnecessarily changing the database schema.

## 4. Search Behaviour

The `search` parameter should:

1. Search product titles and brand names.
2. Be case-insensitive.
3. Ignore leading and trailing whitespace.
4. Return products matching the supplied keyword.
5. Return an empty collection when no products match.

Example:

`GET /api/products?search=soundmax`

The API should return products whose title or brand matches the search term.

Search queries must use parameterised SQL to prevent SQL injection.

## 5. Pagination Behaviour

Pagination must be implemented on the backend.

For a page size of 20:

- Page 1 retrieves records 1–20.
- Page 2 retrieves records 21–40.
- Page 3 retrieves records 41–60.

The backend should calculate:

`OFFSET = (page - 1) × pageSize`

Total pages should be calculated using:

`totalPages = Math.ceil(totalItems / pageSize)`

If no products match, return an empty array and zero total pages.

If the requested page exceeds the available pages, return HTTP 200 with an empty `data` array and the correct pagination metadata. This keeps pagination behaviour predictable.

## 6. Validation Rules

| Input | Validation | Expected behaviour |
| --- | --- | --- |
| page omitted | Use default | Page 1 |
| page = 1 | Valid | Return first page |
| page = 0 | Invalid | HTTP 400 |
| page = -1 | Invalid | HTTP 400 |
| page = abc | Invalid | HTTP 400 |
| page = 1.5 | Invalid | HTTP 400 |
| page[] = 2 | Invalid | HTTP 400 |
| search omitted | Use default | Return all products |
| search = empty | Valid | Return all products |
| search = whitespace | Trim | Return all products |

Reject invalid page parameters rather than silently correcting them.

## 7. Error Responses

All errors should follow a consistent JSON structure.

### Invalid Query Parameter

**HTTP Status:** 400 Bad Request

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters.",
    "details": {
      "page": "Page must be a positive integer."
    }
  }
}
```

### Internal Server Error

**HTTP Status:** 500 Internal Server Error

```json
{
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "An unexpected error occurred."
  }
}
```

Do not expose database credentials, SQL statements or stack traces in production responses.

## 8. Database Requirements

The endpoint reads from the existing `products` table.

The implementation must:

- Retrieve products from PostgreSQL.
- Use parameterised queries.
- Apply search filters before pagination.
- Return the correct total matching record count.
- Apply deterministic sorting.
- Handle database connection and query failures.

The endpoint must not modify product records.

## 9. Frontend Integration Requirements

The frontend consumes the API using JavaScript's `fetch()`.

It must:

1. Display products returned by the API.
2. Display a loading state while fetching.
3. Display a useful error message when a request fails.
4. Provide a retry action.
5. Support keyword searching.
6. Support pagination.
7. Return to page 1 when a new search is performed.
8. Display an appropriate empty state when no products match.
9. Keep the current search term and page reflected in the URL.

## 10. Acceptance Criteria

The endpoint is considered complete when:

- [ ] GET `/api/products` returns HTTP 200.
- [ ] Products are retrieved from PostgreSQL.
- [ ] The response follows the documented JSON structure.
- [ ] Search works across product titles and brands.
- [ ] Search is case-insensitive.
- [ ] Pagination works correctly.
- [ ] Total item counts are accurate.
- [ ] Results are sorted deterministically.
- [ ] Invalid page parameters return HTTP 400.
- [ ] Empty search results return an empty array.
- [ ] SQL queries use parameterised values.
- [ ] Database errors are handled appropriately.
- [ ] The frontend successfully consumes the endpoint.
- [ ] Loading, empty and error states work correctly.

## 11. Scope Exclusions

The following are not part of this API contract:

- Individual product details.
- Shopping cart management.
- Customer registration and authentication.
- Order processing.
- Product reviews and ratings.
- Wishlist functionality.
- Product creation, editing and deletion.

These features must not be introduced into this endpoint. They belong to other project milestones.

---
