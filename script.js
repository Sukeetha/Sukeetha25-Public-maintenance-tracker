// PARKCARE USER LOGIN AND REGISTRATION

const authForm = document.getElementById("authForm");

if (authForm) {

    let isRegistering = false;

    const nameGroup = document.getElementById("nameGroup");
    const confirmGroup = document.getElementById("confirmGroup");
    const formTitle = document.getElementById("formTitle");
    const formSubtitle = document.getElementById("formSubtitle");
    const submitButton = document.getElementById("submitButton");
    const switchButton = document.getElementById("switchButton");
    const switchText = document.getElementById("switchText");
    const message = document.getElementById("message");

    const usersKey = "parkcare_users";

    // Switch between Login and Registration

    switchButton.addEventListener("click", function () {

        isRegistering = !isRegistering;

        nameGroup.classList.toggle("hidden", !isRegistering);
        confirmGroup.classList.toggle("hidden", !isRegistering);

        document.getElementById("name").required = isRegistering;
        document.getElementById("confirmPassword").required =
            isRegistering;

        formTitle.textContent = isRegistering
            ? "Create Account"
            : "Welcome Back!";

        formSubtitle.textContent = isRegistering
            ? "Join ParkCare and help keep parks clean"
            : "Login to your ParkCare account";

        submitButton.textContent = isRegistering
            ? "Register"
            : "Login";

        switchText.childNodes[0].textContent = isRegistering
            ? "Already have an account? "
            : "Don't have an account? ";

        switchButton.textContent = isRegistering
            ? "Login"
            : "Create Account";

        message.textContent = "";
        authForm.reset();
    });

    // Get registered users

    function getUsers() {
        return JSON.parse(localStorage.getItem(usersKey) || "[]");
    }

    // Hash password using browser Web Crypto

    async function hashPassword(password, salt) {

        const encoder = new TextEncoder();

        const key = await crypto.subtle.importKey(
            "raw",
            encoder.encode(password),
            "PBKDF2",
            false,
            ["deriveBits"]
        );

        const hash = await crypto.subtle.deriveBits(
            {
                name: "PBKDF2",
                salt: salt,
                iterations: 120000,
                hash: "SHA-256"
            },
            key,
            256
        );

        return Array.from(new Uint8Array(hash))
            .map(byte => byte.toString(16).padStart(2, "0"))
            .join("");
    }

    // Handle form submission

    authForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        message.textContent = "";
        message.style.color = "#167044";

        const email = document.getElementById("email")
            .value.trim().toLowerCase();

        const password = document.getElementById("password").value;

        if (!crypto.subtle) {
            message.style.color = "red";
            message.textContent =
                "Please open the website using VS Code Live Server.";
            return;
        }

        try {

            const users = getUsers();

            if (isRegistering) {

                const name = document.getElementById("name")
                    .value.trim();

                const confirmPassword =
                    document.getElementById("confirmPassword").value;

                if (name.length < 2) {
                    throw new Error("Please enter your full name.");
                }

                if (password.length < 8) {
                    throw new Error(
                        "Password must contain at least 8 characters."
                    );
                }

                if (password !== confirmPassword) {
                    throw new Error("Passwords do not match.");
                }

                const existingUser = users.find(
                    user => user.email === email
                );

                if (existingUser) {
                    throw new Error(
                        "This email is already registered. Please login."
                    );
                }

                const salt = crypto.getRandomValues(
                    new Uint8Array(16)
                );

                const passwordHash = await hashPassword(
                    password,
                    salt
                );

                const saltString = Array.from(salt)
                    .map(byte => byte.toString(16).padStart(2, "0"))
                    .join("");

                users.push({
                    name: name,
                    email: email,
                    salt: saltString,
                    passwordHash: passwordHash
                });

                localStorage.setItem(
                    usersKey,
                    JSON.stringify(users)
                );

                message.textContent =
                    "Account created successfully! Please login.";

                authForm.reset();

                // Switch to Login mode

                isRegistering = false;

                nameGroup.classList.add("hidden");
                confirmGroup.classList.add("hidden");

                document.getElementById("name").required = false;
                document.getElementById("confirmPassword").required =
                    false;

                formTitle.textContent = "Welcome Back!";
                formSubtitle.textContent =
                    "Login to your ParkCare account";

                submitButton.textContent = "Login";
                switchText.childNodes[0].textContent =
                    "Don't have an account? ";

                switchButton.textContent = "Create Account";

            } else {

                const user = users.find(
                    user => user.email === email
                );

                if (!user) {
                    throw new Error(
                        "Account not found. Please create an account."
                    );
                }

                const salt = new Uint8Array(
                    user.salt.match(/.{2}/g).map(
                        byte => parseInt(byte, 16)
                    )
                );

                const enteredHash = await hashPassword(
                    password,
                    salt
                );

                if (enteredHash !== user.passwordHash) {
                    throw new Error("Incorrect password.");
                }

                // Save logged-in user session

                sessionStorage.setItem(
                    "parkcare_current_user",
                    JSON.stringify({
                        name: user.name,
                        email: user.email
                    })
                );

                message.textContent =
                    "Login successful! Welcome, " + user.name + ".";

                window.location.href = "user-dashboard.html";
            }

        } catch (error) {

            message.style.color = "#d32f2f";
            message.textContent = error.message;

        }

    });

}


// PARKCARE USER DASHBOARD FUNCTIONALITY

const complaintForm = document.getElementById("complaintForm");

if (complaintForm) {

    // Check whether user is logged in

    const currentUser = JSON.parse(
        sessionStorage.getItem("parkcare_current_user") || "null"
    );

    if (!currentUser) {
        window.location.href = "user-login.html";
    } else {

        document.getElementById("userName").textContent =
            currentUser.name;

        document.getElementById("complaintName").value =
            currentUser.name;

        document.getElementById("complaintEmail").value =
            currentUser.email;

        const complaintKey = "parkcare_complaints";

        // Get all complaints

        function getComplaints() {
            return JSON.parse(
                localStorage.getItem(complaintKey) || "[]"
            );
        }

        // Update dashboard statistics and complaint list

        function displayComplaints() {

            const allComplaints = getComplaints();

            const myComplaints = allComplaints.filter(
                complaint => complaint.email === currentUser.email
            );

            document.getElementById("totalCount").textContent =
                myComplaints.length;

            document.getElementById("progressCount").textContent =
                myComplaints.filter(
                    complaint => complaint.status === "In Progress"
                ).length;

            document.getElementById("resolvedCount").textContent =
                myComplaints.filter(
                    complaint => complaint.status === "Resolved"
                ).length;

            const complaintList =
                document.getElementById("complaintList");

            complaintList.replaceChildren();

            if (myComplaints.length === 0) {
                const emptyMessage = document.createElement("p");
                emptyMessage.textContent =
                    "No complaints submitted yet.";
                complaintList.appendChild(emptyMessage);
                return;
            }

            myComplaints.slice().reverse().forEach(complaint => {

                const card = document.createElement("div");
                card.className = "complaint-item";

                const title = document.createElement("h3");
                title.textContent = complaint.title;

                const id = document.createElement("p");
                id.textContent = "Complaint ID: " + complaint.id;

                const park = document.createElement("p");
                park.textContent = "Park: " + complaint.park;

                const description = document.createElement("p");
                description.textContent =
                    "Description: " + complaint.description;

                const status = document.createElement("span");
                status.className = "status-label";

                if (complaint.status === "In Progress") {
                    status.classList.add("status-progress");
                }

                if (complaint.status === "Resolved") {
                    status.classList.add("status-resolved");
                }

                status.textContent = complaint.status;

                card.append(
                    title, id, park, description, status
                );

                complaintList.appendChild(card);
            });
        }

        // Submit a new complaint

        complaintForm.addEventListener("submit",async function(event) {

            event.preventDefault();

            const complaints = getComplaints();

            const nextNumber = Number(
                localStorage.getItem("parkcare_next_id") || "1"
            );
            // Read optional complaint photo
        const photoInput = document.getElementById("complaintPhoto");
        let photoData = "";

        if (photoInput && photoInput.files.length > 0) {
            const photo = photoInput.files[0];

            if (!photo.type.startsWith("image/")) {
                alert("Please select an image file.");
                return;
            }

            if (photo.size > 1024 * 1024) {
                alert("Please select a photo smaller than 1 MB.");
                return;
            }

            photoData = await new Promise((resolve, reject) => {
                const reader = new FileReader();

                reader.onload = () => resolve(reader.result);
                reader.onerror = () => reject(reader.error);

                reader.readAsDataURL(photo);
            });
        }

            const complaint = {
                id: "PMC" + String(nextNumber).padStart(3, "0"),
                name: currentUser.name,
                email: currentUser.email,
                park: document.getElementById("parkName").value,
                title: document.getElementById("complaintTitle").value.trim(),
                description: document.getElementById(
                    "complaintDescription"
                ).value.trim(),
                photo: photoData,
                status: "Yet to be started",
                date: new Date().toLocaleDateString()
            };

            if (!complaint.title || !complaint.description) {
                return;
            }

            complaints.push(complaint);

            localStorage.setItem(
                complaintKey,
                JSON.stringify(complaints)
            );

            localStorage.setItem(
                "parkcare_next_id",
                String(nextNumber + 1)
            );

            document.getElementById("complaintMessage").textContent =
                "Complaint submitted successfully! Your ID is " +
                complaint.id;

            complaintForm.reset();

            document.getElementById("complaintName").value =
                currentUser.name;

            document.getElementById("complaintEmail").value =
                currentUser.email;

            displayComplaints();
        });

        // Logout

        document.getElementById("logoutButton")
            .addEventListener("click", function() {

                sessionStorage.removeItem("parkcare_current_user");

                window.location.href = "user-login.html";
            });

        displayComplaints();
    }
}


// MAINTENANCE HEAD LOGIN

const staffLoginForm = document.getElementById("staffLoginForm");

if (staffLoginForm) {
    staffLoginForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const staffId = document.getElementById("staffId").value.trim();
        const password = document.getElementById("staffPassword").value;
        const message = document.getElementById("staffMessage");

        if (staffId === "2026" && password === "Park@2026") {

            sessionStorage.setItem("parkcare_staff_logged_in", "true");

            message.textContent = "Login successful! Opening dashboard...";
message.style.color = "green";

setTimeout(function() {
    window.location.href = "staff-dashboard.html";
}, 1000);

        } else {
            message.textContent = "Incorrect Login ID or Password.";
            message.style.color = "red";
        }
    });
}


// MAINTENANCE HEAD DASHBOARD

const staffComplaintList =
    document.getElementById("staffComplaintList");

if (staffComplaintList) {

    // Check maintenance head login
    if (sessionStorage.getItem("parkcare_staff_logged_in") !== "true") {
        window.location.href = "staff-login.html";
    } else {

        function displayStaffComplaints() {

            const complaints = JSON.parse(
                localStorage.getItem("parkcare_complaints") || "[]"
            );

            staffComplaintList.innerHTML = "";

            if (complaints.length === 0) {
                staffComplaintList.textContent =
                    "No complaints have been submitted yet.";
                return;
            }

            complaints.forEach(function(complaint) {

                const card = document.createElement("div");
                card.className = "complaint-item";

                const heading = document.createElement("h3");
                heading.textContent =
                    complaint.id + " - " + complaint.title;

                const details = document.createElement("p");
                details.textContent =
                    "User: " + complaint.name +
                    " | Park: " + complaint.park;

                const description = document.createElement("p");
                description.textContent =
                    "Description: " + complaint.description;
                    // Display uploaded complaint photo
                if (complaint.photo) {
                    const photoImage = document.createElement("img");

                    photoImage.src = complaint.photo;
                    photoImage.alt = "Complaint photo";

                    photoImage.style.width = "100%";
                    photoImage.style.maxWidth = "350px";
                    photoImage.style.height = "auto";
                    photoImage.style.borderRadius = "12px";
                    photoImage.style.margin = "12px 0";

                    card.appendChild(photoImage);
                }

                const statusText = document.createElement("p");
                statusText.textContent =
                    "Current Status: " + complaint.status;

                const label = document.createElement("label");
                label.textContent = "Update Status: ";

                const select = document.createElement("select");

                const statuses = [
                    "Yet to be started",
                    "In Progress",
                    "Resolved"
                ];

                statuses.forEach(function(status) {
                    const option = document.createElement("option");
                    option.value = status;
                    option.textContent = status;
                    select.appendChild(option);
                });

                select.value = complaint.status;

                select.addEventListener("change", function() {

                    const allComplaints = JSON.parse(
                        localStorage.getItem("parkcare_complaints") || "[]"
                    );

                    const selectedComplaint = allComplaints.find(
                        item => item.id === complaint.id
                    );

                    if (selectedComplaint) {
                        selectedComplaint.status = select.value;

                        localStorage.setItem(
                            "parkcare_complaints",
                            JSON.stringify(allComplaints)
                        );

                        displayStaffComplaints();
                    }
                });

                label.appendChild(select);

                card.appendChild(heading);
                card.appendChild(details);
                card.appendChild(description);
                card.appendChild(statusText);
                card.appendChild(label);

                staffComplaintList.appendChild(card);
            });
        }

        displayStaffComplaints();
    }

    // Staff logout
    const staffLogoutButton =
        document.getElementById("staffLogoutButton");

    if (staffLogoutButton) {
        staffLogoutButton.addEventListener("click", function() {
            sessionStorage.removeItem("parkcare_staff_logged_in");
            window.location.href = "staff-login.html";
        });
    }
}