import pandas as pd
import pickle
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, balanced_accuracy_score, classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline


df=pd.read_csv("dataset/WineQT.csv")
#print(df.info())
#print(df.describe())
#print(df.islnull.sum())#0
#print(df.duplicated().sum())#0
#1.separate feature and target
X = df.drop(columns=['quality', 'Id'])
y = df['quality']
#2.split data
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    random_state=42,
    stratify=y
)
#3.creating logistic regression pipeline
model=Pipeline([
    ("scalar",StandardScaler()),
    ("classifier",LogisticRegression(max_iter=2000))
])
#4.train the model
model.fit(X_train,y_train)
#5.generate predictions
y_pred=model.predict(X_test)

# 6. Evaluate model
print("LOGISTIC REGRESSION RESULTS")

print("Accuracy:",
      accuracy_score(y_test, y_pred))
print(classification_report(
    y_test,
    y_pred,
    zero_division=0
))



'''
knn algorithm code
'''
from sklearn.model_selection import GridSearchCV, StratifiedKFold

# 1. Create KNN pipeline
knn_pipeline = Pipeline([
    ('scaler', StandardScaler()),
    ('classifier', KNeighborsClassifier())
])

# 2. Define hyperparameters
param_grid = {
    'classifier__n_neighbors': [
        1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21
    ],

    'classifier__weights': [
        'uniform',
        'distance'
    ],

    'classifier__p': [
        1,
        2
    ]
}

# 3. Cross-validation strategy
cv = StratifiedKFold(
    n_splits=5,
    shuffle=True,
    random_state=42
)

# 4. Create GridSearchCV
grid_search = GridSearchCV(
    estimator=knn_pipeline,
    param_grid=param_grid,
    scoring={
        'macro_f1': 'f1_macro',
        'balanced_accuracy': 'balanced_accuracy',
        'accuracy': 'accuracy'
    },
    refit='macro_f1',
    cv=cv,
    n_jobs=-1,
    return_train_score=True
)

# 5. Train and search
grid_search.fit(X_train, y_train)

# 6. Best parameters
print("\nBEST PARAMETERS")
print(grid_search.best_params_)

print("\nBEST CROSS-VALIDATION MACRO F1")
print(grid_search.best_score_)

# 7. Best model
best_knn = grid_search.best_estimator_

# 8. Predictions on test set
tuned_pred = best_knn.predict(X_test)

# 9. Evaluate
print("\nTUNED KNN RESULTS")

print("Accuracy:",
      accuracy_score(y_test, tuned_pred))

print("Balanced Accuracy:",
      balanced_accuracy_score(y_test, tuned_pred))

print("\nClassification Report")

print(classification_report(
    y_test,
    tuned_pred,
    zero_division=0
))

# 10. Show top configurations
cv_results = pd.DataFrame(grid_search.cv_results_)

top_results = cv_results.sort_values(
    by='mean_test_macro_f1',
    ascending=False
)

print("\nTOP 10 CONFIGURATIONS")

print(top_results[[
    'param_classifier__n_neighbors',
    'param_classifier__weights',
    'param_classifier__p',
    'mean_test_macro_f1',
    'mean_test_balanced_accuracy',
    'mean_test_accuracy'
]].head(10).to_string(index=False))


with open("backend/wine_model_knn.pkl", 'wb') as f:
    pickle.dump(best_knn, f)

