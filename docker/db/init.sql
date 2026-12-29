-- Idempotent schema and deterministic seed data for BookCart (AnkitSharma-007/BookCart)
-- Adapted from upstream DBScript/BookDB.txt (Scaffold-DbContext header removed).
-- Book rows reuse real cover filenames shipped in upstream BookCart/wwwroot/Upload/.

IF DB_ID('BookDB') IS NULL
BEGIN
    CREATE DATABASE BookDB;
END
GO

USE BookDB;
GO

IF OBJECT_ID('dbo.Categories', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Categories (
        CategoryID int IDENTITY(1,1) PRIMARY KEY,
        CategoryName varchar(20) NOT NULL
    );
END
GO

IF NOT EXISTS (SELECT 1 FROM dbo.Categories)
BEGIN
    INSERT INTO dbo.Categories (CategoryName) VALUES ('Biography');
    INSERT INTO dbo.Categories (CategoryName) VALUES ('Fiction');
    INSERT INTO dbo.Categories (CategoryName) VALUES ('Mystery');
    INSERT INTO dbo.Categories (CategoryName) VALUES ('Fantasy');
    INSERT INTO dbo.Categories (CategoryName) VALUES ('Romance');
END
GO

IF OBJECT_ID('dbo.UserType', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.UserType (
        UserTypeID int IDENTITY(1,1) PRIMARY KEY,
        UserTypeName varchar(20) NOT NULL
    );
END
GO

IF NOT EXISTS (SELECT 1 FROM dbo.UserType)
BEGIN
    INSERT INTO dbo.UserType (UserTypeName) VALUES ('Admin');
    INSERT INTO dbo.UserType (UserTypeName) VALUES ('User');
END
GO

IF OBJECT_ID('dbo.UserMaster', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.UserMaster (
        UserID int IDENTITY(1,1) PRIMARY KEY,
        FirstName varchar(20) NOT NULL,
        LastName varchar(20) NOT NULL,
        Username varchar(20) NOT NULL,
        Password varchar(40) NOT NULL,
        Gender varchar(6) NOT NULL,
        UserTypeID int NOT NULL
    );
END
GO

-- Upstream default admin seed account for local/CI BookCart QA container
IF NOT EXISTS (SELECT 1 FROM dbo.UserMaster WHERE Username = 'adminuser')
BEGIN
    INSERT INTO dbo.UserMaster (FirstName, LastName, Username, Password, Gender, UserTypeID)
    VALUES ('Ankit', 'Sharma', 'adminuser', 'qwerty', 'Male', 1);
END
GO

IF OBJECT_ID('dbo.Book', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Book (
        BookID int IDENTITY(1,1) PRIMARY KEY,
        Title varchar(100) NOT NULL,
        Author varchar(100) NOT NULL,
        Category varchar(20) NOT NULL,
        Price decimal(10, 2) NOT NULL,
        CoverFileName varchar(100) NULL
    );
END
GO

-- Deterministic 15-book catalog (3 per category) referencing verified upstream Upload assets
IF NOT EXISTS (SELECT 1 FROM dbo.Book)
BEGIN
    INSERT INTO dbo.Book (Title, Author, Category, Price, CoverFileName) VALUES
        ('Harry Potter and the Philosopher''s Stone', 'J.K. Rowling', 'Fantasy', 236.00, '19805d81-0d1d-4f3a-b0e0-a1936bf89e14HP1.jpg'),
        ('Harry Potter and the Chamber of Secrets', 'J.K. Rowling', 'Fantasy', 235.00, '9d8f4978-0ef8-42d0-873a-4eb583439237HP2.jpg'),
        ('Harry Potter and the Prisoner of Azkaban', 'J.K. Rowling', 'Fantasy', 213.00, 'c63ade52-3f90-41fa-980a-1136b6ad2128HP3.jpg'),
        ('Harry Potter and the Goblet of Fire', 'J.K. Rowling', 'Fiction', 321.00, '9d31690d-3b1d-4faa-a1d2-3a680a935008HP4.jpg'),
        ('Harry Potter and the Order of the Phoenix', 'J.K. Rowling', 'Fiction', 432.00, '8f5f8b64-794c-4dbb-b369-6cc9cc762ce0HP5.jpg'),
        ('Slayer', 'Kiersten White', 'Fiction', 1234.00, '6d91b7b0-b8d1-41ad-a0ef-65e2324fc1b3Slayer.jpg'),
        ('Harry Potter and the Half-Blood Prince', 'J.K. Rowling', 'Mystery', 433.00, 'cff3d5ee-71f3-43d8-8625-33abcd48659eHP6.jpg'),
        ('The Silent Witness', 'A. K. Rao', 'Mystery', 550.00, '03f196d3-61c1-4bb8-99d9-b1a2d0e84ef718799023.jpg'),
        ('Midnight Clue', 'R. N. Sen', 'Mystery', 640.00, '2141f7a1-e6b8-4d88-91e3-0d3a141117be39086215.jpg'),
        ('Harry Potter and the Deathly Hallows', 'J.K. Rowling', 'Biography', 325.00, '4ec2ffb6-b21a-43ce-bf90-04d56ec72644HP7.jpg'),
        ('Founders at Work', 'J. Livingston', 'Biography', 799.00, '15396272-e3ec-4b1c-97d0-d2e841898f55aa.jpg'),
        ('Journey of Code', 'M. Patel', 'Biography', 450.00, '24cd89a7-737f-490e-8c8e-cbeac7eac054tt.jpg'),
        ('Letters in Autumn', 'S. Kapoor', 'Romance', 299.00, '07492ea6-09fb-46e9-8c9b-8a8f51afe989qq.jpg'),
        ('Harbor Lights', 'E. Verma', 'Romance', 380.00, '267e7cea-d66e-4e00-a220-c0ee7e70fdaf33322.jpg'),
        ('Second Chapter', 'N. Mehta', 'Romance', 520.00, 'Default_image.jpg');
END
GO

IF OBJECT_ID('dbo.Cart', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Cart (
        CartId varchar(36) PRIMARY KEY,
        UserID int NOT NULL,
        DateCreated datetime NOT NULL
    );
END
GO

IF OBJECT_ID('dbo.CartItems', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.CartItems (
        CartItemId int IDENTITY(1,1) PRIMARY KEY,
        CartId varchar(36) NOT NULL,
        ProductId int NOT NULL,
        Quantity int NOT NULL
    );
END
GO

IF OBJECT_ID('dbo.CustomerOrders', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.CustomerOrders (
        OrderId varchar(20) PRIMARY KEY,
        UserID int NOT NULL,
        DateCreated datetime NOT NULL,
        CartTotal decimal(10,2) NOT NULL
    );
END
GO

IF OBJECT_ID('dbo.CustomerOrderDetails', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.CustomerOrderDetails (
        OrderDetailsId int IDENTITY(1,1) PRIMARY KEY,
        OrderId varchar(20) NOT NULL,
        ProductId int NOT NULL,
        Quantity int NOT NULL,
        Price decimal(10,2) NOT NULL
    );
END
GO

IF OBJECT_ID('dbo.Wishlist', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Wishlist (
        WishlistId varchar(36) PRIMARY KEY,
        UserID int NOT NULL,
        DateCreated datetime NOT NULL
    );
END
GO

IF OBJECT_ID('dbo.WishlistItems', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.WishlistItems (
        WishlistItemId int IDENTITY(1,1) PRIMARY KEY,
        WishlistId varchar(36) NOT NULL,
        ProductId int NOT NULL
    );
END
GO
