# Requirements Document

## Introduction

A Women Safety Web Application is a browser-based personal safety tool built with HTML, CSS, JavaScript, and Bootstrap. The application provides a professional dashboard that enables users to trigger SOS alerts, track their live location, manage emergency contacts, monitor their safety status, and review a log of recent safety-related actions. The app simulates real-world safety product behavior using browser APIs and localStorage, with no backend dependency.

## Glossary

- **App**: The Women Safety Web Application as a whole
- **Dashboard**: The main content area presenting all safety features in a unified layout
- **SOS_Button**: The primary emergency trigger control rendered prominently in red
- **Location_Tracker**: The component that reads the browser Geolocation API and displays coordinates and a map placeholder
- **Contact_Manager**: The component responsible for adding, editing, deleting, and displaying emergency contacts
- **Contact**: A stored emergency contact record containing a name and phone number
- **Alert_Popup**: The modal overlay displayed when an SOS event is triggered
- **Safety_Indicator**: The UI element that reflects the current safety status ("Safe" or "At Risk")
- **Activity_Log**: The panel that records and displays timestamped entries of recent safety actions
- **Theme_Toggle**: The control that switches the App between dark and light visual modes
- **localStorage**: The browser-native key-value storage used to persist contacts and theme preference
- **Sidebar**: The vertical navigation panel containing icon-and-label links to dashboard sections
- **Navbar**: The top horizontal bar containing the profile area and notifications icon

---

## Requirements

### Requirement 1: SOS Emergency Button

**User Story:** As a user in an emergency, I want to trigger an SOS alert with a single button press, so that I can quickly signal distress and simulate notifying my emergency contacts.

#### Acceptance Criteria

1. THE Dashboard SHALL render the SOS_Button in a visually prominent style using a red accent color.
2. WHEN the SOS_Button is clicked, THE Alert_Popup SHALL appear within 300ms displaying an emergency alert message.
3. WHEN the SOS_Button is clicked, THE Activity_Log SHALL record a timestamped entry with the text "SOS Alert Triggered".
4. WHEN the SOS_Button is clicked, THE Safety_Indicator SHALL transition to "At Risk" status.
5. WHEN the Alert_Popup is displayed, THE Alert_Popup SHALL list all stored Contacts as simulated alert recipients.
6. WHEN the Alert_Popup is dismissed by the user, THE Alert_Popup SHALL close and return focus to the Dashboard.
7. IF no Contacts are stored, THEN THE Alert_Popup SHALL display a message indicating that no emergency contacts are configured.

---

### Requirement 2: Live Location Tracking

**User Story:** As a user, I want to see my current geographic location displayed in real time, so that I can share or monitor my position during a safety situation.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Location_Tracker SHALL request location permission from the browser Geolocation API.
2. WHEN location permission is granted, THE Location_Tracker SHALL display the current latitude and longitude values on the Dashboard.
3. WHEN location permission is granted, THE Location_Tracker SHALL update the displayed coordinates whenever the device position changes.
4. WHEN the user clicks the "Share Location" button, THE Activity_Log SHALL record a timestamped entry with the text "Location Shared".
5. THE Dashboard SHALL render a map placeholder section adjacent to the coordinate display to represent where a live map would appear.
6. IF location permission is denied, THEN THE Location_Tracker SHALL display a message stating "Location access denied. Please enable location permissions."
7. IF the Geolocation API is unavailable in the browser, THEN THE Location_Tracker SHALL display a message stating "Geolocation is not supported by this browser."

---

### Requirement 3: Emergency Contact Management

**User Story:** As a user, I want to add, edit, and delete emergency contacts, so that I can maintain an up-to-date list of people to notify during an emergency.

#### Acceptance Criteria

1. THE Contact_Manager SHALL provide a form with fields for contact name and phone number.
2. WHEN the user submits the contact form with a valid name and a phone number containing 7 to 15 digits, THE Contact_Manager SHALL save the Contact to localStorage and display it in the contacts list.
3. WHEN the user submits the contact form with an empty name field, THE Contact_Manager SHALL display a validation error message "Name is required."
4. WHEN the user submits the contact form with a phone number containing fewer than 7 digits or non-numeric characters, THE Contact_Manager SHALL display a validation error message "Enter a valid phone number (7–15 digits)."
5. WHEN the user clicks the edit button on a Contact, THE Contact_Manager SHALL populate the form fields with the existing contact data for modification.
6. WHEN the user saves an edited Contact, THE Contact_Manager SHALL update the stored record in localStorage and refresh the contacts list.
7. WHEN the user clicks the delete button on a Contact, THE Contact_Manager SHALL remove the Contact from localStorage and remove it from the contacts list.
8. THE Contact_Manager SHALL render a quick-call button for each Contact that visually simulates initiating a phone call.
9. WHEN the Dashboard loads, THE Contact_Manager SHALL retrieve and display all Contacts previously saved in localStorage.
10. IF no Contacts exist in localStorage, THEN THE Contact_Manager SHALL display a message stating "No emergency contacts added yet."

---

### Requirement 4: Safety Status Indicator

**User Story:** As a user, I want a visible safety status indicator, so that I can see at a glance whether my current status is safe or at risk.

#### Acceptance Criteria

1. THE Safety_Indicator SHALL display "Safe" status with a green visual style when the App initializes.
2. WHEN the SOS_Button is clicked, THE Safety_Indicator SHALL change to display "At Risk" status with a red visual style.
3. WHEN the user clicks the "Mark Safe" button, THE Safety_Indicator SHALL return to "Safe" status with a green visual style.
4. WHEN the Safety_Indicator transitions to "At Risk", THE Activity_Log SHALL record a timestamped entry with the text "Status changed to At Risk".
5. WHEN the Safety_Indicator transitions to "Safe", THE Activity_Log SHALL record a timestamped entry with the text "Status changed to Safe".

---

### Requirement 5: Activity Log

**User Story:** As a user, I want to see a chronological log of my recent safety actions, so that I can review what happened and when.

#### Acceptance Criteria

1. THE Activity_Log SHALL display entries in reverse chronological order with the most recent entry at the top.
2. WHEN a new entry is added, THE Activity_Log SHALL prepend the entry with a timestamp formatted as "HH:MM:SS".
3. THE Activity_Log SHALL retain log entries for the duration of the browser session.
4. WHEN the user clicks the "Clear Log" button, THE Activity_Log SHALL remove all entries and display a message stating "No activity recorded yet."
5. THE Activity_Log SHALL display a maximum of 50 entries, discarding the oldest entry when the limit is exceeded.

---

### Requirement 6: Dashboard Layout and Navigation

**User Story:** As a user, I want a professional and intuitive dashboard layout, so that I can navigate all safety features quickly and efficiently.

#### Acceptance Criteria

1. THE Dashboard SHALL render a Sidebar containing icon-and-label navigation links to the SOS, Location, Contacts, and Activity Log sections.
2. THE Dashboard SHALL render a Navbar at the top containing a profile avatar area and a notifications icon.
3. THE Dashboard SHALL use a responsive grid system so that all panels reflow correctly on screen widths from 320px to 2560px.
4. WHEN a Sidebar navigation link is clicked, THE Dashboard SHALL smooth-scroll to the corresponding section.
5. WHEN the viewport width is below 768px, THE Sidebar SHALL collapse into a hamburger menu toggle.
6. THE Dashboard SHALL apply glassmorphism card styling (frosted background, subtle border, soft shadow) to all content panels.

---

### Requirement 7: Visual Design and Theme

**User Story:** As a user, I want a visually polished and modern interface, so that the app feels trustworthy and professional.

#### Acceptance Criteria

1. THE App SHALL apply a dark theme by default using a deep purple and pink gradient as the primary color palette.
2. THE App SHALL load a Google Font (Inter or Poppins) for all body and heading text.
3. THE App SHALL use Font Awesome or Bootstrap Icons for all iconography throughout the interface.
4. THE App SHALL apply smooth CSS transitions of 200ms to 400ms on all interactive elements including buttons, cards, and navigation links.
5. THE App SHALL display a full-screen loading animation for a minimum of 1000ms on initial page load before revealing the Dashboard.
6. THE App SHALL apply hover effects (scale transform and shadow elevation) to all card and button elements.

---

### Requirement 8: Dark/Light Mode Toggle

**User Story:** As a user, I want to switch between dark and light modes, so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE Theme_Toggle SHALL be accessible from the Navbar at all times.
2. WHEN the Theme_Toggle is activated, THE App SHALL switch between dark and light color schemes within 300ms.
3. WHEN the Theme_Toggle is activated, THE App SHALL save the selected theme preference to localStorage.
4. WHEN the Dashboard loads, THE App SHALL read the saved theme preference from localStorage and apply it before the Dashboard is rendered.
5. IF no theme preference is stored in localStorage, THEN THE App SHALL apply the dark theme by default.

---

### Requirement 9: Code Structure and Technical Standards

**User Story:** As a developer, I want the codebase to be modular and organized, so that the app is maintainable and extensible.

#### Acceptance Criteria

1. THE App SHALL be organized into exactly three files: `index.html`, `style.css`, and `script.js`.
2. THE App SHALL use Bootstrap for the responsive grid layout and base component styles.
3. THE App SHALL use only Vanilla JavaScript with no external JavaScript frameworks or libraries beyond Bootstrap.
4. THE App SHALL use localStorage exclusively for all client-side data persistence including contacts and theme preference.
5. THE App SHALL be fully functional on all modern browsers including Chrome, Firefox, Safari, and Edge without requiring a build step.
6. THE script.js file SHALL organize functionality into clearly named functions grouped by feature (SOS, location, contacts, log, theme).
